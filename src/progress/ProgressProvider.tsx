import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, PropsWithChildren, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';
import { initialProgress, Progress } from './progressModel';
import { createProgressStore, ProgressStore } from './progressStore';
export type { Progress, PracticeRecord } from './progressModel';
type ProgressContextValue = { progress: Progress; completeChallenge: (id: string, xp: number) => Promise<boolean> };
const ProgressContext = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: PropsWithChildren) {
  const [progress, setProgress] = useState<Progress>(initialProgress);
  const storeRef = useRef<ProgressStore | null>(null);
  if (!storeRef.current) storeRef.current = createProgressStore(AsyncStorage);
  const progressStore = storeRef.current;
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    progressStore.load()
      .then(result => {
        if (!active) return;
        setProgress(result.progress);
        if (!result.valid) {
          console.warn('ReplyRush progress could not be parsed; leaving stored data untouched.');
          return;
        }
        if (result.migrationError) console.warn('Could not migrate ReplyRush progress yet', result.migrationError);
      })
      .catch(error => {
        console.warn('Could not load ReplyRush progress; writes are paused to protect saved data.', error);
      })
      .finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);

  const completeChallenge = async (id: string, awardXp: number) => {
    const wasAwarded = await progressStore.completeChallenge(id, awardXp);
    setProgress(progressStore.getSnapshot());
    return wasAwarded;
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
