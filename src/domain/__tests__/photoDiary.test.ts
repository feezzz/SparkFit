import { act, createElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createMemoryPhotoStorageAdapter,
  defaultPhotoStorageAdapter,
  type PhotoStorageAdapter,
} from '../../storage/photoStorageAdapter';
import { createMemoryStorageAdapter } from '../../storage/storageAdapter';
import {
  createInitialAppData,
  FitnessProvider,
  useFitness,
  type FitnessContextValue,
} from '../../store/FitnessContext';
import type { AppDataState, CheckInPhotoMeta, DailyWorkoutLog } from '../../types/fitness';
import { parseAndValidateBackup, serializeBackup } from '../backup';
import {
  applyAddPhotoToLog,
  applyRemovePhotoFromLog,
  applyTogglePhotoWatermark,
  collectPhotoIdsFromLogs,
  listPhotoGalleryItems,
} from '../photoDiary';
import { createExerciseLogFromExercise } from '../planResolver';

vi.mock('react-native', () => ({
  AppState: { addEventListener: () => ({ remove: vi.fn() }) },
  Platform: { OS: 'web' },
}));
vi.mock('expo-haptics', () => ({}));
vi.mock('@react-native-async-storage/async-storage', () => ({ default: {} }));

const today = '2026-12-31';
const yesterday = '2026-12-30';
const now = '2026-12-31T02:00:00.000Z';
const later = '2026-12-31T03:00:00.000Z';
const uri = 'data:image/jpeg;base64,QUJD';

function photo(id: string, date = today): CheckInPhotoMeta {
  return { id, date, createdAt: `${date}T02:00:00.000Z`, showWatermark: true };
}

function day(date: string, ...photos: CheckInPhotoMeta[]): DailyWorkoutLog {
  return {
    date, title: '上肢训练', status: 'completed', exercises: [], isCustomOverride: false,
    ...(photos.length ? { photos } : {}),
  };
}

function initial(...days: DailyWorkoutLog[]): AppDataState {
  return { ...createInitialAppData(now), logs: Object.fromEntries(days.map((log) => [log.date, log])) };
}

describe('check-in photo metadata', () => {
  it('saves an unsaved day, defaults the watermark on and caps each date at three photos', () => {
    const prev = initial();
    const current = { ...day(today), status: 'planned' as const };
    const first = applyAddPhotoToLog(prev, current, {}, now);
    if (!first.ok) throw new Error(first.error);
    expect(first.photo).toMatchObject({
      id: expect.stringMatching(/^photo_/), date: today, createdAt: now, showWatermark: true,
    });
    expect(first.state.logs[today]).toMatchObject({ status: 'planned', updatedAt: now, photos: [first.photo] });
    expect(prev.logs).toEqual({});
    const input = { id: 'second', width: 720, height: 1080, showWatermark: false, caption: '加油' };
    const second = applyAddPhotoToLog(first.state, first.state.logs[today], input, later);
    if (!second.ok) throw new Error(second.error);
    expect(second.photo).toEqual({ ...input, date: today, createdAt: later });
    const third = applyAddPhotoToLog(second.state, second.state.logs[today], { id: 'third' }, later);
    if (!third.ok) throw new Error(third.error);
    expect(collectPhotoIdsFromLogs(third.state.logs)).toEqual([first.photo.id, 'second', 'third']);
    expect(applyAddPhotoToLog(third.state, third.state.logs[today], {}, later))
      .toEqual({ ok: false, error: '每天最多保存 3 张打卡照片' });
    expect(applyAddPhotoToLog(third.state, day(yesterday), {}, later).ok).toBe(true);
  });

  it('edits only the requested photo without mutating snapshots or touching missing ids', () => {
    const a = photo('a');
    const b = photo('b');
    const prev = initial(day(today, a, b));
    const toggled = applyTogglePhotoWatermark(prev, today, 'b', now);
    expect(toggled.logs[today]).toMatchObject({ updatedAt: now, photos: [a, { ...b, showWatermark: false }] });
    expect(b.showWatermark).toBe(true);
    expect(applyTogglePhotoWatermark(toggled, today, 'b', later).logs[today].photos).toEqual([a, b]);
    const removed = applyRemovePhotoFromLog(toggled, today, 'b', later);
    expect(removed.logs[today]).toMatchObject({ updatedAt: later, photos: [a] });
    expect(prev.logs[today].photos).toEqual([a, b]);
    for (const edit of [applyRemovePhotoFromLog, applyTogglePhotoWatermark]) {
      expect(edit(removed, today, 'b', later)).toBe(removed);
      expect(edit(removed, yesterday, 'a', later)).toBe(removed);
    }
  });

  it('orders days and times newest first and counts actual sets and streaks through photo-free days', () => {
    const early = photo('early');
    const late = { ...photo('late'), createdAt: later };
    const current = day(today, early, late);
    const exercise = initial().exercises[0];
    current.exercises = [
      createExerciseLogFromExercise(exercise, { targetSets: 3 }),
      createExerciseLogFromExercise(exercise, { targetSets: 1 }),
    ];
    current.exercises[0].sets[0].completed = true;
    current.exercises[0].sets[2].completed = true;
    const logs = initial(
      current,
      day('2026-12-26', photo('first', '2026-12-26')),
      { ...day('2026-12-27', photo('pending', '2026-12-27')), status: 'planned' },
      day(yesterday),
      day('2026-12-29', photo('restart', '2026-12-29')),
      day('2027-01-01', photo('new-year', '2027-01-01'))
    ).logs;
    const gallery = listPhotoGalleryItems(logs);
    expect(gallery.map((item) => [item.photo.id, item.streakAtDate])).toEqual([
      ['new-year', 4], ['late', 3], ['early', 3], ['restart', 1], ['pending', 0], ['first', 1],
    ]);
    expect(gallery[1]).toEqual({
      photo: late, date: today, workoutTitle: '上肢训练', practicedCount: 1, completedSets: 2, streakAtDate: 3,
    });
    expect(current.photos).toEqual([early, late]);
    expect(listPhotoGalleryItems({})).toEqual([]);
  });
});

describe('version 1 photo backups', () => {
  it('accepts legacy logs and round-trips all photo metadata', () => {
    const legacy = initial(day(yesterday));
    const data = initial(day(today, {
      ...photo('p'), width: 720, height: 1080, showWatermark: false, caption: '晨练',
    }));
    expect(parseAndValidateBackup(JSON.stringify(legacy))).toMatchObject({ ok: true, data: legacy });
    expect(parseAndValidateBackup(serializeBackup(data, later))).toEqual({ ok: true, data, exportedAt: later });
  });

  it.each([
    null, {}, [null], [photo('')], [photo('../outside')], [photo('p', yesterday)],
    [photo('p'), photo('p')], ['a', 'b', 'c', 'd'].map((id) => photo(id)),
    ...[
      { createdAt: 'invalid' }, { showWatermark: 1 }, { width: -1 }, { height: '1080' }, { caption: null },
    ].map((patch) => [{ ...photo('p'), ...patch }]),
  ].map((photos) => ({ photos })))('rejects malformed photos %j', ({ photos }) => {
    const data = { ...initial(), logs: { [today]: { ...day(today), photos } } };
    expect(parseAndValidateBackup(JSON.stringify(data)).ok).toBe(false);
  });
});

describe('offline photo storage', () => {
  it('falls back to memory without IndexedDB, supports batch operations and isolates stores', async () => {
    const storage = defaultPhotoStorageAdapter;
    expect(await storage.savePhoto('a', uri)).toBe(uri);
    await storage.savePhoto('b', 'other');
    expect(await storage.loadPhotos(['a', 'missing', 'b'])).toEqual({ a: uri, b: 'other' });
    expect(await createMemoryPhotoStorageAdapter().loadPhoto('a')).toBeNull();
    await storage.deletePhotos(['a', 'missing']);
    expect(await storage.loadPhoto('a')).toBeNull();
    expect(await storage.loadPhoto('b')).toBe('other');
    await storage.clearAllPhotos();
    expect(await storage.loadPhotos(['a', 'b'])).toEqual({});
  });
});

describe('FitnessProvider photos', () => {
  let fitness: FitnessContextValue;
  let photos: PhotoStorageAdapter;
  let root: { render(node: ReactNode): void; unmount(): void };

  function Probe() {
    fitness = useFitness();
    return null;
  }

  beforeEach(async () => {
    const { createRoot } = await vi.importActual<{
      createRoot(container: EventTarget): typeof root;
    }>('react-dom/client');
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    vi.stubGlobal('document', new EventTarget());
    vi.stubGlobal('window', { document, HTMLIFrameElement: class {} });
    root = createRoot(Object.assign(new EventTarget(), {
      nodeType: 1, tagName: 'DIV', ownerDocument: document,
    }));
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval', 'setTimeout', 'clearTimeout'] });
    vi.setSystemTime(new Date(2026, 11, 31, 12));
    photos = createMemoryPhotoStorageAdapter();
  });

  afterEach(() => {
    act(() => root.unmount());
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  async function mount(state = initial()) {
    const storage = createMemoryStorageAdapter(state);
    await act(async () => {
      root.render(createElement(FitnessProvider, { storage, photoStorage: photos, children: createElement(Probe) }));
    });
    expect(fitness.hydrated).toBe(true);
    return storage;
  }

  it('publishes the saved URI, persists metadata only and removes a single file', async () => {
    const storage = await mount();
    const save = photos.savePhoto;
    photos.savePhoto = (id) => save(id, 'file:///saved.jpg');
    await act(async () => {
      const added = await fitness.addPhotoToToday({ uri, caption: '训练完成' });
      expect(added).toMatchObject({ ok: true, photo: { caption: '训练完成' } });
    });
    const { id } = fitness.photoGallery[0].photo;
    expect(fitness.photoUriMap).toEqual({ [id]: 'file:///saved.jpg' });
    expect((await storage.load())?.logs[today].photos).toEqual(fitness.todayLog.photos);
    expect(fitness.exportBackupJson()).not.toContain(uri);
    expect(fitness.exportBackupJson()).not.toContain('file:///saved.jpg');
    act(() => fitness.togglePhotoWatermark(today, id));
    expect(fitness.photoGallery[0].photo.showWatermark).toBe(false);
    await act(() => fitness.removePhotoFromDate(yesterday, id));
    expect(await photos.loadPhoto(id)).toBe('file:///saved.jpg');
    await act(() => fitness.removePhotoFromDate(today, id));
    expect(fitness.photoGallery).toEqual([]);
    expect(fitness.photoUriMap).toEqual({});
    expect(await photos.loadPhoto(id)).toBeNull();
  });

  it('restores both deleted days and cleared check-ins instantly, keeping files past expiry', async () => {
    await photos.savePhoto('a', uri);
    await photos.savePhoto('b', 'today-uri');
    await mount(initial(day(yesterday, photo('a', yesterday)), day(today, photo('b'))));
    expect(fitness.photoUriMap).toEqual({ a: uri, b: 'today-uri' });
    act(() => fitness.deleteHistoryLog(yesterday));
    expect(fitness.photoGallery.map((item) => item.photo.id)).toEqual(['b']);
    expect(await photos.loadPhoto('a')).toBe(uri);
    act(() => vi.advanceTimersByTime(4999));
    act(() => fitness.restoreLastUndo());
    expect(fitness.photoGallery[1].photo.id).toBe('a');
    expect(fitness.photoUriMap.a).toBe(uri);
    act(() => fitness.undoTodayCheckIn('clear_all'));
    expect(fitness.todayLog.photos).toBeUndefined();
    expect(await photos.loadPhoto('b')).toBe('today-uri');
    act(() => fitness.restoreLastUndo());
    expect(fitness.photoGallery[0].photo.id).toBe('b');
    expect(fitness.photoUriMap.b).toBe('today-uri');
    act(() => fitness.deleteHistoryLog(yesterday));
    act(() => vi.advanceTimersByTime(5001));
    expect(fitness.undoSnapshot).toBeNull();
    expect(await photos.loadPhoto('a')).toBe(uri);
  });

  it.each(['clearAllHistoryLogs', 'resetAllData'] as const)('%s also clears orphaned files and undo', async (command) => {
    await photos.savePhoto('a', uri);
    await photos.savePhoto('orphan', 'orphan-uri');
    await mount(initial(day(today, photo('a'))));
    act(() => fitness.deleteHistoryLog(today));
    await act(async () => { fitness[command](); });
    act(() => fitness.restoreLastUndo());
    expect(fitness.photoUriMap).toEqual({});
    expect(fitness.photoGallery).toEqual([]);
    expect(await photos.loadPhotos(['a', 'orphan'])).toEqual({});
  });

  it('hydrates imported references, tolerates missing files and keeps photos when refreshing the plan', async () => {
    await mount();
    await photos.savePhoto('a', uri);
    const load = vi.spyOn(photos, 'loadPhotos');
    const data = initial({ ...day(today, photo('a'), photo('missing')), status: 'planned' });
    await act(async () => {
      expect(fitness.importBackupJson(serializeBackup(data))).toEqual({ ok: true });
    });
    expect(fitness.photoUriMap).toEqual({ a: uri });
    act(() => fitness.setTodayRestDay(true));
    act(() => fitness.resetTodayToPlan());
    act(() => fitness.setActivePlan(null));
    expect(fitness.todayLog.photos).toEqual(data.logs[today].photos);
    expect(load).toHaveBeenCalledTimes(1);
    await photos.savePhoto('missing', 'restored-uri');
    await act(async () => { fitness.importBackupJson(serializeBackup(data)); });
    expect(fitness.photoUriMap.missing).toBe('restored-uri');
  });

  it('ignores a late batch read after history is cleared', async () => {
    const loading = Promise.withResolvers<Record<string, string>>();
    photos.loadPhotos = () => loading.promise;
    await mount(initial(day(today, photo('a'))));
    act(() => fitness.clearAllHistoryLogs());
    await act(async () => { loading.resolve({ a: uri }); });
    expect(fitness.photoUriMap).toEqual({});
    expect(fitness.photoGallery).toEqual([]);
  });

  it('never publishes a failed save or resurrects a photo after a global clear', async () => {
    await mount();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(photos, 'savePhoto').mockRejectedValueOnce(new Error('disk full'));
    await act(async () => {
      expect((await fitness.addPhotoToToday({ uri })).ok).toBe(false);
    });
    expect(fitness.data.logs).toEqual({});
    const saved = Promise.withResolvers<string>();
    let photoId = '';
    const save = photos.savePhoto;
    photos.savePhoto = async (id) => {
      photoId = id;
      return save(id, await saved.promise);
    };
    await act(async () => {
      const adding = fitness.addPhotoToToday({ uri });
      fitness.clearAllHistoryLogs();
      saved.resolve(uri);
      expect((await adding).ok).toBe(false);
    });
    expect(await photos.loadPhoto(photoId)).toBeNull();
    expect(fitness.data.logs).toEqual({});
    expect(fitness.photoUriMap).toEqual({});
  });

  it('enforces the cap across concurrent saves without dropping intervening edits', async () => {
    await mount();
    await act(async () => {
      const adding = ['a', 'b', 'c', 'd'].map((value) => fitness.addPhotoToToday({ uri: value }));
      fitness.completeTodayCheckIn();
      const results = await Promise.all(adding);
      expect(results.filter((result) => result.ok)).toHaveLength(3);
      expect(results).toContainEqual({ ok: false, error: '每天最多保存 3 张打卡照片' });
    });
    expect(fitness.todayLog.status).toBe('completed');
    expect(fitness.photoGallery).toHaveLength(3);
    expect(Object.values(fitness.photoUriMap)).toEqual(['a', 'b', 'c']);
  });
});
