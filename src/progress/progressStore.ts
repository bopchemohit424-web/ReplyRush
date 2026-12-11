import { completeProgress, decodeProgress, initialProgress, Progress } from './progressModel';

export const PROGRESS_STORAGE_KEY = '@replyrush/progress-v1';

export type KeyValueStorage = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
};

export type ProgressLoadResult = {
  progress: Progress;
  valid: boolean;
  migrationError: unknown | null;
};

/** Keeps persistence policy independent from React so it can be tested with a fake store. */
export function createProgressStore(storage: KeyValueStorage, storageKey = PROGRESS_STORAGE_KEY) {
  let current = initialProgress;
  let canWrite = false;
  let writeQueue: Promise<void> = Promise.resolve();

  async function load(): Promise<ProgressLoadResult> {
    const raw = await storage.getItem(storageKey);
    const decoded = decodeProgress(raw);
    current = decoded.progress;
    canWrite = decoded.valid;
    let migrationError: unknown | null = null;

    if (raw !== null && decoded.valid && decoded.needsMigration) {
      try {
        await storage.setItem(storageKey, JSON.stringify(decoded.progress));
      } catch (error) {
        migrationError = error;
      }
    }

    return { progress: current, valid: decoded.valid, migrationError };
  }

  function completeChallenge(challengeId: string, awardXp: number, date?: string) {
    const operation = writeQueue.then(async () => {
      if (!canWrite) throw new Error('Progress storage is unavailable; saved data was left unchanged.');

      const previous = current;
      const result = completeProgress(previous, challengeId, awardXp, date);
      current = result.progress;
      try {
        await storage.setItem(storageKey, JSON.stringify(result.progress));
      } catch (error) {
        current = previous;
        throw error;
      }
      return result.xpAwarded;
    });

    writeQueue = operation.then(() => undefined, () => undefined);
    return operation;
  }

  return {
    load,
    completeChallenge,
    getSnapshot: () => current,
  };
}

export type ProgressStore = ReturnType<typeof createProgressStore>;
