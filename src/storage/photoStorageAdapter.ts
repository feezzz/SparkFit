export interface PhotoStorageAdapter {
  savePhoto(photoId: string, sourceUri: string): Promise<string>;
  loadPhoto(photoId: string): Promise<string | null>;
  loadPhotos(photoIds: string[]): Promise<Record<string, string>>;
  deletePhoto(photoId: string): Promise<void>;
  deletePhotos(photoIds: string[]): Promise<void>;
  clearAllPhotos(): Promise<void>;
}

function withSinglePhotoMethods(
  storage: Omit<PhotoStorageAdapter, 'loadPhoto' | 'deletePhoto'>
): PhotoStorageAdapter {
  return {
    ...storage,
    async loadPhoto(id) {
      const photos = await storage.loadPhotos([id]);
      return typeof photos[id] === 'string' ? photos[id] : null;
    },
    deletePhoto: (id) => storage.deletePhotos([id]),
  };
}

export function createMemoryPhotoStorageAdapter(): PhotoStorageAdapter {
  const photos = new Map<string, string>();
  return withSinglePhotoMethods({
    async savePhoto(id, uri) {
      photos.set(id, uri);
      return uri;
    },
    async loadPhotos(ids) {
      return Object.fromEntries(ids.filter((id) => photos.has(id)).map((id) => [id, photos.get(id)!]));
    },
    async deletePhotos(ids) {
      for (const id of ids) photos.delete(id);
    },
    async clearAllPhotos() {
      photos.clear();
    },
  });
}

const STORE = 'photos';

function openPhotoDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('sparkfit_photos_db', 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE, { keyPath: 'id' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function createWebPhotoStorageAdapter(db: IDBDatabase): PhotoStorageAdapter {
  function transact(mode: IDBTransactionMode, run: (store: IDBObjectStore) => void): Promise<void> {
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE, mode);
      // A successful put can still be rolled back, e.g. when the quota is exceeded.
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error);
      run(transaction.objectStore(STORE));
    });
  }

  return withSinglePhotoMethods({
    async savePhoto(id, uri) {
      await transact('readwrite', (store) => store.put({ id, uri }));
      return uri;
    },
    async loadPhotos(ids) {
      const photos = new Map<string, string>();
      await transact('readonly', (store) => {
        for (const id of ids) {
          const request = store.get(id);
          request.onsuccess = () => {
            if (request.result) photos.set(id, request.result.uri);
          };
        }
      });
      return Object.fromEntries(photos);
    },
    deletePhotos(ids) {
      return transact('readwrite', (store) => {
        for (const id of ids) store.delete(id);
      });
    },
    clearAllPhotos: () => transact('readwrite', (store) => store.clear()),
  });
}

async function createNativePhotoStorageAdapter(): Promise<PhotoStorageAdapter> {
  const { Directory, File, Paths } = await import('expo-file-system');
  const directory = new Directory(Paths.document, 'sparkfit_photos');
  function photoFile(id: string) {
    if (!/^[a-zA-Z0-9_-]+$/.test(id)) throw new Error('无效的照片 ID');
    return new File(directory, `${id}.jpg`);
  }

  return withSinglePhotoMethods({
    async savePhoto(id, uri) {
      const destination = photoFile(id);
      directory.create({ idempotent: true, intermediates: true });
      if (uri.startsWith('data:image/')) {
        const [, base64] = uri.split(';base64,');
        if (!base64) throw new Error('无效的照片内容');
        await destination.write(base64, { encoding: 'base64' });
      } else {
        await new File(uri).copy(destination, { overwrite: true });
      }
      return destination.uri;
    },
    async loadPhotos(ids) {
      const photos = new Map<string, string>();
      for (const id of ids) {
        try {
          const file = photoFile(id);
          if (file.exists) photos.set(id, file.uri);
        } catch (error) {
          console.warn('[SparkFit] Failed to load photo:', error);
        }
      }
      return Object.fromEntries(photos);
    },
    async deletePhotos(ids) {
      for (const id of ids) {
        const file = photoFile(id);
        if (file.exists) file.delete();
      }
    },
    async clearAllPhotos() {
      if (directory.exists) directory.delete();
    },
  });
}

async function selectPhotoStorage(): Promise<PhotoStorageAdapter> {
  // Keep the memory adapter usable in headless environments without React Native.
  const native = await import('react-native').catch(() => null);
  if (native && native.Platform.OS !== 'web') return createNativePhotoStorageAdapter();
  try {
    if (typeof indexedDB !== 'undefined') return createWebPhotoStorageAdapter(await openPhotoDatabase());
  } catch {
    // Private browsing can expose indexedDB but deny opening it.
  }
  return createMemoryPhotoStorageAdapter();
}

let selected: Promise<PhotoStorageAdapter> | undefined;
function getStorage() {
  return selected ??= selectPhotoStorage();
}

export const defaultPhotoStorageAdapter = withSinglePhotoMethods({
  async savePhoto(id, uri) {
    return (await getStorage()).savePhoto(id, uri);
  },
  async loadPhotos(ids) {
    return (await getStorage()).loadPhotos(ids);
  },
  async deletePhotos(ids) {
    return (await getStorage()).deletePhotos(ids);
  },
  async clearAllPhotos() {
    return (await getStorage()).clearAllPhotos();
  },
});
