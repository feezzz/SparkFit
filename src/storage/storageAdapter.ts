import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AppDataState } from '../types/fitness';

export const STORAGE_KEY = 'sparkfit_app_data_v1';

export interface StorageAdapter {
  load(): Promise<AppDataState | null>;
  save(state: AppDataState): Promise<void>;
  clear(): Promise<void>;
}

export const asyncStorageAdapter: StorageAdapter = {
  async load(): Promise<AppDataState | null> {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as AppDataState;
      if (parsed && parsed.schemaVersion === 1 && parsed.profile && Array.isArray(parsed.exercises)) {
        return parsed;
      }
      return null;
    } catch (err) {
      console.warn('[SparkFit] Failed to load persisted state:', err);
      return null;
    }
  },
  async save(state: AppDataState): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.warn('[SparkFit] Failed to save state:', err);
    }
  },
  async clear(): Promise<void> {
    await AsyncStorage.removeItem(STORAGE_KEY);
  },
};

export function createMemoryStorageAdapter(initial: AppDataState | null = null): StorageAdapter {
  let memory: AppDataState | null = initial ? JSON.parse(JSON.stringify(initial)) : null;
  return {
    async load() {
      return memory ? (JSON.parse(JSON.stringify(memory)) as AppDataState) : null;
    },
    async save(state) {
      memory = JSON.parse(JSON.stringify(state)) as AppDataState;
    },
    async clear() {
      memory = null;
    },
  };
}
