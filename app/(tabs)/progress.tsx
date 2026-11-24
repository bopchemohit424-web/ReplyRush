import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { Screen } from '../../src/components/Screen';
import { useProgress } from '../../src/progress/ProgressProvider';
import { colors } from '../../src/theme';

const XP_PER_LEVEL = 800;
const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export default function ProgressScreen() {
  const { progress } = useProgress();
  const level = Math.floor(progress.xp / XP_PER_LEVEL) + 1;
  const levelXp = progress.xp % XP_PER_LEVEL;
  const progressRatio = levelXp / XP_PER_LEVEL;
  const animatedProgress = useRef(new Animated.Value(0)).current;
  const today = new Date();
  const todayKey = dateKey(today);
  const practicedDates = new Set(progress.practiceHistory.map(record => record.date));
  if (progress.lastPracticeDate) practicedDates.add(progress.lastPracticeDate);
  const week = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6 + index);
    const key = dateKey(date);
    return {
      label: WEEKDAYS[date.getDay()],
      calendarDay: String(date.getDate()),
      practiced: practicedDates.has(key),
      today: key === todayKey,
    };
  });

  useEffect(() => {
    Animated.timing(animatedProgress, { toValue: progressRatio, duration: 650, useNativeDriver: false }).start();
  }, [animatedProgress, progressRatio]);

  return (
    <Screen>
      <View style={styles.heading}>
        <Text style={styles.kicker}>YOUR JOURNEY</Text>
        <Text style={styles.title}>Progress</Text>
        <Text style={styles.caption}>Every practice round moves you forward.</Text>
      </View>

      <LinearGradient colors={['#292755', '#1B2A4B', '#152A42']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.xpCard}>
        <View style={styles.xpTop}>
          <View style={styles.xpIcon}><Ionicons name="sparkles" size={19} color={colors.lilac} /></View>
          <View style={styles.levelPill}><Text style={styles.levelPillText}>LEVEL {level}</Text></View>
        </View>
        <Text style={styles.xpNumber}>{progress.xp.toLocaleString()} <Text style={styles.xpUnit}>XP</Text></Text>
        <Text style={styles.xpCaption}>Total experience earned</Text>
        <View style={styles.levelRow}><Text style={styles.levelProgressLabel}>LEVEL {level} PROGRESS</Text><Text style={styles.levelProgressValue}>{levelXp} / {XP_PER_LEVEL} XP</Text></View>
        <View accessibilityRole="progressbar" accessibilityLabel={`Level ${level} progress`} accessibilityValue={{ min: 0, max: XP_PER_LEVEL, now: levelXp }} style={styles.track}>
          <Animated.View style={[styles.fill, { width: animatedProgress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]} />
        </View>
        <Text style={styles.nextLevel}>{XP_PER_LEVEL - levelXp} XP to Level {level + 1}</Text>
      </LinearGradient>

      <View style={styles.statsRow}>
        <View style={[styles.statCard, styles.statCardPurple]}>
          <View style={[styles.statIcon, { backgroundColor: '#392D5B' }]}><Text style={styles.flame}>🔥</Text></View>
          <Text style={styles.statValue}>{progress.currentStreak}</Text>
          <Text style={styles.statLabel}>Current streak</Text>
          <Text style={styles.statHint}>{progress.currentStreak === 1 ? 'day' : 'days'} in a row</Text>
        </View>
        <View style={styles.statCard}>
          <View style={[styles.statIcon, { backgroundColor: '#1F3650' }]}><Ionicons name="trophy-outline" size={17} color={colors.blue} /></View>
          <Text style={[styles.statValue, styles.statValueSmall]}>{progress.longestStreak}</Text>
          <Text style={styles.statLabel}>Longest streak</Text>
          <Text style={styles.statHint}>{progress.longestStreak === 0 ? 'Your best run will show here' : progress.longestStreak === 1 ? 'day at your best' : 'days at your best'}</Text>
        </View>
      </View>

      <View style={styles.completedCard}>
        <View style={styles.completedIcon}><Ionicons name="checkmark-done" size={19} color={colors.mint} /></View>
        <View style={styles.completedText}><Text style={styles.completedTitle}>Challenges completed</Text><Text style={styles.completedCaption}>Unique completed practice rounds</Text></View>
        <Text style={styles.completedValue}>{progress.completedChallengeIds.length}</Text>
      </View>

      <View style={styles.weekCard}>
        <View style={styles.weekHeader}>
          <View><Text style={styles.sectionTitle}>Last 7 days</Text><Text style={styles.sectionCaption}>Completed practice by date</Text></View>
          <View style={styles.weekIcon}><Ionicons name="calendar-outline" size={17} color={colors.lilac} /></View>
        </View>
        <View style={styles.weekGrid}>{week.map((day, index) => <View key={index} style={styles.weekDay}>
          <View style={[styles.dayBar, day.practiced && styles.dayBarActive, day.today && styles.dayBarToday]}>
            {day.practiced ? <Ionicons name="checkmark" size={14} color="#10172B" /> : day.today ? <View style={styles.todayDot} /> : null}
          </View>
          <Text style={[styles.dayLabel, day.today && styles.dayLabelToday]}>{day.label}</Text>
          <Text style={[styles.calendarDay, day.today && styles.dayLabelToday]}>{day.calendarDay}</Text>
        </View>)}</View>
        <Text style={styles.weekFootnote}>Earlier daily history cannot be reconstructed; new practice dates are saved from now on.</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { gap: 7 }, kicker: { color: colors.lilac, fontSize: 9, letterSpacing: 1.5, fontWeight: '700' }, title: { color: colors.text, fontSize: 30, fontWeight: '800', letterSpacing: -0.6 }, caption: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  xpCard: { borderRadius: 22, padding: 19, borderWidth: 1, borderColor: '#45466F', overflow: 'hidden' }, xpTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, xpIcon: { width: 38, height: 38, borderRadius: 13, backgroundColor: '#39345F', alignItems: 'center', justifyContent: 'center' }, levelPill: { backgroundColor: '#10182E99', borderRadius: 20, paddingVertical: 7, paddingHorizontal: 10 }, levelPillText: { color: '#D1C7FF', fontSize: 9, fontWeight: '800', letterSpacing: 0.8 }, xpNumber: { color: colors.text, fontSize: 37, fontWeight: '800', letterSpacing: -1.1, marginTop: 13 }, xpUnit: { color: colors.lilac, fontSize: 16, letterSpacing: 0 }, xpCaption: { color: '#B8C1D6', fontSize: 11, marginTop: -2 }, levelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 19, marginBottom: 8 }, levelProgressLabel: { color: '#B7B8D4', fontSize: 9, fontWeight: '700', letterSpacing: 0.7 }, levelProgressValue: { color: '#E1E5F3', fontSize: 10, fontWeight: '700' }, track: { height: 7, borderRadius: 8, backgroundColor: '#FFFFFF24', overflow: 'hidden' }, fill: { height: '100%', borderRadius: 8, backgroundColor: colors.blue }, nextLevel: { color: '#AEB9D0', fontSize: 10, marginTop: 8, textAlign: 'right' },
  statsRow: { flexDirection: 'row', gap: 12 }, statCard: { flex: 1, minWidth: 0, backgroundColor: colors.surface, borderColor: colors.stroke, borderWidth: 1, borderRadius: 19, padding: 15 }, statCardPurple: { backgroundColor: '#171A32', borderColor: '#373253' }, statIcon: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center' }, flame: { fontSize: 17 }, statValue: { color: colors.text, fontSize: 25, fontWeight: '800', marginTop: 12 }, statValueSmall: { color: '#C9D1E2' }, statLabel: { color: '#E3E7F2', fontSize: 11, fontWeight: '700', marginTop: 2 }, statHint: { color: colors.muted, fontSize: 9, marginTop: 5 },
  completedCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface, borderColor: colors.stroke, borderWidth: 1, borderRadius: 18, padding: 15 }, completedIcon: { width: 39, height: 39, borderRadius: 13, backgroundColor: '#1D3B3B', alignItems: 'center', justifyContent: 'center' }, completedText: { flex: 1, gap: 4 }, completedTitle: { color: colors.text, fontSize: 12, fontWeight: '700' }, completedCaption: { color: colors.muted, fontSize: 9 }, completedValue: { color: colors.mint, fontSize: 23, fontWeight: '800' },
  weekCard: { backgroundColor: colors.surface, borderColor: colors.stroke, borderWidth: 1, borderRadius: 19, padding: 16 }, weekHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, sectionTitle: { color: colors.text, fontSize: 15, fontWeight: '700' }, sectionCaption: { color: colors.muted, fontSize: 10, marginTop: 4 }, weekIcon: { width: 34, height: 34, borderRadius: 12, backgroundColor: '#2C2949', alignItems: 'center', justifyContent: 'center' }, weekGrid: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 18 }, weekDay: { flex: 1, alignItems: 'center', gap: 6 }, dayBar: { height: 36, width: '68%', maxWidth: 40, minWidth: 28, borderRadius: 12, backgroundColor: '#1C2940', borderWidth: 1, borderColor: '#303D57', alignItems: 'center', justifyContent: 'center' }, dayBarActive: { backgroundColor: colors.lilac, borderColor: '#C6B8FF' }, dayBarToday: { borderColor: colors.blue }, todayDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.blue }, dayLabel: { color: '#7E8AA3', fontSize: 9, fontWeight: '600' }, calendarDay: { color: '#9BA7C2', fontSize: 9, fontWeight: '600' }, dayLabelToday: { color: colors.blue }, weekFootnote: { color: '#74819A', fontSize: 9, lineHeight: 14, marginTop: 14 },
});
