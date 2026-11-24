import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, PropsWithChildren, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';
import { completeProgress, decodeProgress, initialProgress, Progress } from './progressModel';

const STORAGE_KEY = '@replyrush/progress-v1';
export type { Progress, PracticeRecord } from './progressModel';
type ProgressContextValue = { progress: Progress; completeChallenge: (id: string, xp: number) => Promise<boolean> };
const ProgressContext = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: PropsWithChildren) {
  const [progress, setProgress] = useState<Progress>(initialProgress);
  const progressRef = useRef(initialProgress);
  const canWriteRef = useRef(false);
  const writeQueueRef = useRef<Promise<void>>(Promise.resolve());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then(async raw => {
        if (!active) return;
        const decoded = decodeProgress(raw);
        progressRef.current = decoded.progress;
        setProgress(decoded.progress);
        canWriteRef.current = decoded.valid;
        if (!decoded.valid) {
          console.warn('ReplyRush progress could not be parsed; leaving stored data untouched.');
          return;
        }
        if (raw !== null && decoded.needsMigration) {
          try {
            await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(decoded.progress));
          } catch (error) {
            console.warn('Could not migrate ReplyRush progress yet', error);
          }
        }
      })
      .catch(error => {
        canWriteRef.current = false;
        console.warn('Could not load ReplyRush progress; writes are paused to protect saved data.', error);
      })
      .finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);

  const completeChallenge = (id: string, awardXp: number) => {
    const operation = writeQueueRef.current.then(async () => {
      if (!canWriteRef.current) throw new Error('Progress storage is unavailable; saved data was left unchanged.');
      const current = progressRef.current;
      const result = completeProgress(current, id, awardXp);
      progressRef.current = result.progress;
      setProgress(result.progress);
      try {
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(result.progress));
      } catch (error) {
        progressRef.current = current;
        setProgress(current);
        throw error;
      }
      return result.xpAwarded;
    });
    writeQueueRef.current = operation.then(() => undefined, () => undefined);
    return operation;
  };

  const value = useMemo(() => ({ progress, completeChallenge }), [progress]);
  if (!ready) return <View style={styles.loading}><ActivityIndicator color={colors.lilac} /><Text style={styles.loadingText}>Loading your progress…</Text></View>;
  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress() {
  const value = useContext(ProgressContext);
  if (!value) throw new Error('useProgress must be used inside ProgressProvider');
  return value;
}

const styles = StyleSheet.create({ loading: { flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center', gap: 12 }, loadingText: { color: colors.muted, fontSize: 12 } });
