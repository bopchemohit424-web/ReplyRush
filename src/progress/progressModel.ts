export type PracticeRecord = { challengeId: string; date: string };

export type WeeklyActivityDay = { date: string; label: string; calendarDay: string; practiced: boolean; today: boolean };

export type Progress = {
  schemaVersion: 2;
  xp: number;
  completedChallengeIds: string[];
  currentStreak: number;
  longestStreak: number;
  lastPracticeDate: string | null;
  practiceHistory: PracticeRecord[];
};

export const initialProgress: Progress = {
  schemaVersion: 2,
  xp: 0,
  completedChallengeIds: [],
  currentStreak: 0,
  longestStreak: 0,
  lastPracticeDate: null,
  practiceHistory: [],
};

export function localDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Last seven local calendar dates, based only on dated saved activity. */
export function getWeeklyActivity(history: PracticeRecord[], lastPracticeDate: string | null, today = new Date()): WeeklyActivityDay[] {
  const practicedDates = new Set(history.map(record => record.date));
  if (isDateKey(lastPracticeDate)) practicedDates.add(lastPracticeDate);
  const todayKey = localDateKey(today);
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6 + index);
    const key = localDateKey(date);
    return {
      date: key,
      label: ['S', 'M', 'T', 'W', 'T', 'F', 'S'][date.getDay()],
      calendarDay: String(date.getDate()),
      practiced: practicedDates.has(key),
      today: key === todayKey,
    };
  });
}

export function isDateKey(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export function dayDistance(previous: string, current: string) {
  const [py, pm, pd] = previous.split('-').map(Number);
  const [cy, cm, cd] = current.split('-').map(Number);
  return (Date.UTC(cy, cm - 1, cd) - Date.UTC(py, pm - 1, pd)) / 86_400_000;
}

function trailingStreak(dates: Set<string>, endDate: string) {
  let count = 0;
  let cursor = endDate;
  while (dates.has(cursor)) {
    count += 1;
    const [year, month, day] = cursor.split('-').map(Number);
    const previous = new Date(Date.UTC(year, month - 1, day - 1));
    cursor = `${previous.getUTCFullYear()}-${String(previous.getUTCMonth() + 1).padStart(2, '0')}-${String(previous.getUTCDate()).padStart(2, '0')}`;
  }
  return count;
}

function longestStreakIn(dates: Set<string>) {
  let longest = 0;
  for (const date of dates) longest = Math.max(longest, trailingStreak(dates, date));
  return longest;
}

type ProgressDecode = { progress: Progress; valid: boolean; needsMigration: boolean };

/** Reads both the original v1 payload and the additive history schema without discarding saved totals. */
export function decodeProgress(raw: string | null): ProgressDecode {
  if (!raw) return { progress: initialProgress, valid: true, needsMigration: false };

  try {
    const value = JSON.parse(raw) as Partial<Progress> & { schemaVersion?: number };
    const xp = Number.isFinite(value.xp) && (value.xp ?? -1) >= 0 ? value.xp! : 0;
    const completedChallengeIds = Array.isArray(value.completedChallengeIds)
      ? value.completedChallengeIds.filter((id): id is string => typeof id === 'string')
      : [];
    const currentStreak = Number.isInteger(value.currentStreak) && (value.currentStreak ?? -1) >= 0 ? value.currentStreak! : 0;
    const lastPracticeDate = typeof value.lastPracticeDate === 'string' ? value.lastPracticeDate : null;
    const practiceHistory = Array.isArray(value.practiceHistory)
      ? value.practiceHistory.filter((item): item is PracticeRecord =>
          Boolean(item && typeof item.challengeId === 'string' && item.challengeId.length > 0 && isDateKey(item.date)),
        )
      : [];
    const datedPractice = new Set(practiceHistory.map(item => item.date));
    if (isDateKey(lastPracticeDate)) datedPractice.add(lastPracticeDate);
    const storedLongest = Number.isInteger(value.longestStreak) && (value.longestStreak ?? -1) >= 0 ? value.longestStreak! : 0;
    const longestStreak = Math.max(storedLongest, currentStreak, longestStreakIn(datedPractice));
    const needsMigration = value.schemaVersion !== 2 || !Array.isArray(value.practiceHistory) || !Number.isInteger(value.longestStreak);

    return {
      progress: { schemaVersion: 2, xp, completedChallengeIds, currentStreak, longestStreak, lastPracticeDate, practiceHistory },
      valid: true,
      needsMigration,
    };
  } catch {
    // Leave invalid stored data untouched; the provider prevents later writes from replacing it.
    return { progress: initialProgress, valid: false, needsMigration: false };
  }
}

export function completeProgress(current: Progress, challengeId: string, awardXp: number, date = localDateKey()) {
  if (!isDateKey(date)) throw new Error('Practice date must use local YYYY-MM-DD format.');

  const alreadyCompleted = current.completedChallengeIds.includes(challengeId);
  const alreadyRecorded = current.practiceHistory.some(record => record.challengeId === challengeId && record.date === date);
  const practiceHistory = alreadyRecorded ? current.practiceHistory : [...current.practiceHistory, { challengeId, date }];
  const previousPracticeDates = new Set(current.practiceHistory.map(record => record.date));
  if (isDateKey(current.lastPracticeDate)) previousPracticeDates.add(current.lastPracticeDate);
  const previousLastDate = [...previousPracticeDates].sort().at(-1) ?? null;
  const previousStreak = previousLastDate
    ? Math.max(current.currentStreak, trailingStreak(previousPracticeDates, previousLastDate))
    : current.currentStreak;
  const practiceDates = new Set(previousPracticeDates);
  practiceDates.add(date);

  let nextCurrentStreak: number;
  if (previousLastDate === date) {
    nextCurrentStreak = previousStreak;
  } else if (previousLastDate && dayDistance(previousLastDate, date) === 1) {
    nextCurrentStreak = previousStreak + 1;
  } else if (previousLastDate && dayDistance(previousLastDate, date) < 0) {
    // A device clock change into the past should not erase an already-earned streak.
    nextCurrentStreak = current.currentStreak;
  } else {
    nextCurrentStreak = 1;
  }

  const lastPracticeDate = previousLastDate && previousLastDate > date ? previousLastDate : date;
  const longestStreak = Math.max(current.longestStreak, current.currentStreak, nextCurrentStreak, longestStreakIn(practiceDates));
  const next: Progress = {
    schemaVersion: 2,
    xp: current.xp + (alreadyCompleted ? 0 : awardXp),
    completedChallengeIds: alreadyCompleted ? current.completedChallengeIds : [...current.completedChallengeIds, challengeId],
    currentStreak: nextCurrentStreak,
    longestStreak,
    lastPracticeDate,
    practiceHistory,
  };
  return { progress: next, xpAwarded: !alreadyCompleted, recordAdded: !alreadyRecorded };
}
