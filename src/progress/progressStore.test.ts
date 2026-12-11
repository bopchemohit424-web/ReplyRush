import { createProgressStore, KeyValueStorage } from './progressStore';

function memoryStorage(raw: string | null = null): KeyValueStorage & { value: string | null; failNextWrite: boolean } {
  const store = {
    value: raw,
    failNextWrite: false,
    getItem: async () => store.value,
    setItem: async (_key: string, value: string) => {
      if (store.failNextWrite) {
        store.failNextWrite = false;
        throw new Error('disk full');
      }
      store.value = value;
    },
  };
  return store;
}

describe('progress persistence', () => {
  it('does not write over malformed saved data', async () => {
    const storage = memoryStorage('{invalid');
    const store = createProgressStore(storage);
    const loaded = await store.load();
    expect(loaded.valid).toBe(false);
    await expect(store.completeChallenge('quick-reply', 20, '2026-12-11')).rejects.toThrow('storage is unavailable');
    expect(storage.value).toBe('{invalid');
  });

  it('rolls back in-memory progress on write failure and permits a later retry', async () => {
    const storage = memoryStorage();
    const store = createProgressStore(storage);
    await store.load();
    storage.failNextWrite = true;
    await expect(store.completeChallenge('quick-reply', 20, '2026-12-11')).rejects.toThrow('disk full');
    expect(store.getSnapshot().xp).toBe(0);
    expect(storage.value).toBeNull();
    await expect(store.completeChallenge('quick-reply', 20, '2026-12-11')).resolves.toBe(true);
    expect(store.getSnapshot().xp).toBe(20);
  });

  it('migrates valid legacy progress and preserves its totals', async () => {
    const storage = memoryStorage(JSON.stringify({ xp: 40, completedChallengeIds: ['quick-reply'], currentStreak: 1, lastPracticeDate: '2026-12-10' }));
    const loaded = await createProgressStore(storage).load();
    expect(loaded.progress.xp).toBe(40);
    expect(loaded.progress.completedChallengeIds).toEqual(['quick-reply']);
    expect(JSON.parse(storage.value!).schemaVersion).toBe(2);
  });
});
