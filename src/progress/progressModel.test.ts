import { completeProgress, decodeProgress, getWeeklyActivity, initialProgress } from './progressModel';

describe('progress model', () => {
  it('awards XP only once per challenge id', () => {
    const first = completeProgress(initialProgress, 'quick-reply', 20, '2026-12-10');
    const repeated = completeProgress(first.progress, 'quick-reply', 20, '2026-12-11');
    expect(first.progress.xp).toBe(20);
    expect(repeated.progress.xp).toBe(20);
    expect(repeated.xpAwarded).toBe(false);
  });

  it('counts same-day practice once and consecutive dates once each', () => {
    const first = completeProgress(initialProgress, 'a', 20, '2026-12-10').progress;
    const sameDay = completeProgress(first, 'b', 20, '2026-12-10').progress;
    const nextDay = completeProgress(sameDay, 'c', 20, '2026-12-11').progress;
    expect(sameDay.currentStreak).toBe(1);
    expect(nextDay.currentStreak).toBe(2);
  });

  it('resets a broken streak and retains the longest streak', () => {
    let progress = initialProgress;
    for (const [id, date] of [['a', '2026-12-01'], ['b', '2026-12-02'], ['c', '2026-12-03'], ['d', '2026-12-05']] as const) {
      progress = completeProgress(progress, id, 20, date).progress;
    }
    expect(progress.currentStreak).toBe(1);
    expect(progress.longestStreak).toBe(3);
  });

  it('migrates legacy totals without discarding XP or completed IDs', () => {
    const decoded = decodeProgress(JSON.stringify({ xp: 80, completedChallengeIds: ['quick-reply'], currentStreak: 2, lastPracticeDate: '2026-12-10' }));
    expect(decoded.valid).toBe(true);
    expect(decoded.needsMigration).toBe(true);
    expect(decoded.progress).toMatchObject({ xp: 80, completedChallengeIds: ['quick-reply'], currentStreak: 2, longestStreak: 2, schemaVersion: 2 });
  });

  it('preserves malformed storage as invalid instead of treating it as reset data', () => {
    expect(decodeProgress('{bad json')).toMatchObject({ valid: false, needsMigration: false });
  });

  it('marks only actual saved practice dates in the last seven days', () => {
    const week = getWeeklyActivity([
      { challengeId: 'a', date: '2026-12-07' },
      { challengeId: 'b', date: '2026-12-09' },
    ], '2026-12-09', new Date(2026, 11, 11, 12));
    expect(week.map(day => day.date)).toEqual(['2026-12-05', '2026-12-06', '2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11']);
    expect(week.filter(day => day.practiced).map(day => day.date)).toEqual(['2026-12-07', '2026-12-09']);
    expect(week[6].today).toBe(true);
  });
});
