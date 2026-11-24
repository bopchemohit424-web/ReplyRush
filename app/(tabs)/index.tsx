import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { PracticeCard } from '../../src/components/PracticeCard';
import { Screen } from '../../src/components/Screen';
import { SectionTitle } from '../../src/components/SectionTitle';
import { challenges } from '../../src/data/challenges';
import { useProgress } from '../../src/progress/ProgressProvider';
import { colors } from '../../src/theme';

export default function HomeScreen() {
  const router = useRouter();
  const { progress } = useProgress();
  const levelXp = progress.xp % 800;
  const level = Math.floor(progress.xp / 800) + 1;
  const week = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    const mondayOffset = (date.getDay() + 6) % 7;
    date.setDate(date.getDate() - mondayOffset + index);
    const dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    const streakStart = new Date();
    if (progress.lastPracticeDate) {
      const [year, month, day] = progress.lastPracticeDate.split('-').map(Number);
      streakStart.setFullYear(year, month - 1, day);
      streakStart.setDate(streakStart.getDate() - progress.currentStreak + 1);
    }
    const streakStartKey = `${streakStart.getFullYear()}-${String(streakStart.getMonth() + 1).padStart(2, '0')}-${String(streakStart.getDate()).padStart(2, '0')}`;
    return { day: ['M', 'T', 'W', 'T', 'F', 'S', 'S'][index], done: Boolean(progress.lastPracticeDate && dateKey >= streakStartKey && dateKey <= progress.lastPracticeDate), isToday: index === mondayOffset };
  });
  const start = (id: string) => router.push({ pathname: '/challenge/[id]', params: { id } });
  return <Screen>
    <View style={styles.header}><View><Text style={styles.brand}>REPLY<Text style={styles.brandAccent}>RUSH</Text></Text><Text style={styles.eyebrow}>YOUR CONFIDENCE, IN MOTION</Text></View><Pressable accessibilityRole="button" accessibilityLabel="Open profile" onPress={() => router.push('/profile')} style={styles.avatar}><Text style={styles.avatarText}>A</Text><View style={styles.online} /></Pressable></View>
    <LinearGradient colors={['#22234B', '#19264B', '#142B48']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
      <View style={styles.heroGlow} /><View style={styles.heroTop}><View style={styles.level}><Ionicons name="sparkles" color={colors.lilac} size={13} /><Text style={styles.levelText}>LEVEL {String(level).padStart(2, '0')} · QUICK THINKER</Text></View><View style={styles.streak}><Text style={styles.flame}>🔥</Text><Text style={styles.streakNumber}>{progress.currentStreak}</Text></View></View>
      <Text style={styles.greeting}>Ready when{'\n'}you are.</Text><Text style={styles.heroDescription}>Small practice. Big confidence.{'\n'}Your next great reply starts here.</Text>
      <Pressable accessibilityRole="button" onPress={() => start('quick-reply')} style={({ pressed }) => [styles.primaryButton, pressed && styles.buttonPressed]}><Text style={styles.primaryText}>Start a quick round</Text><Ionicons name="arrow-forward" color="#11152B" size={17} /></Pressable>
      <View style={styles.heroFoot}><Text style={styles.xpHint}>+20 XP first time</Text><View style={styles.progressLine}><View style={[styles.progressFill, { width: `${(levelXp / 800) * 100}%` }]} /></View><Text style={styles.progressLabel}>{levelXp} / 800 XP</Text></View>
    </LinearGradient>
    <View style={styles.weekCard}><View style={styles.weekTitle}><View><Text style={styles.weekHeading}>Your streak</Text><Text style={styles.weekCaption}>A little practice adds up</Text></View><Text style={styles.streakCopy}>🔥 {progress.currentStreak} {progress.currentStreak === 1 ? 'day' : 'days'}</Text></View><View style={styles.days}>{week.map((item, index) => <View key={index} style={styles.day}><View style={[styles.dayDot, item.done && styles.dayDone]}>{item.done ? <Ionicons name="checkmark" size={14} color="#10182B" /> : item.isToday ? <View style={styles.todayDot} /> : null}</View><Text style={[styles.dayLabel, item.isToday && styles.todayLabel]}>{item.day}</Text></View>)}</View></View>
    <View style={styles.section}><SectionTitle title="Pick your practice" action="See all" onAction={() => router.push('/practice')} /><View style={styles.cards}>{challenges.map(item => <PracticeCard key={item.id} item={item} onPress={() => start(item.id)} />)}</View></View>
    <View style={styles.tip}><View style={styles.tipIcon}><Ionicons name="bulb" color={colors.amber} size={17} /></View><View style={{ flex: 1, gap: 4 }}><Text style={styles.tipTitle}>Today's confidence cue</Text><Text style={styles.tipText}>Take one beat before you answer. A pause can sound thoughtful, not uncertain.</Text></View></View>
    <Text style={styles.disclaimer}>Practice tools are here to help you build your own voice.</Text>
  </Screen>;
}
const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 1 }, brand: { color: colors.text, fontSize: 15, fontWeight: '900', letterSpacing: 2.3 }, brandAccent: { color: colors.lilac }, eyebrow: { color: '#8390AD', fontSize: 8, letterSpacing: 1.5, fontWeight: '600', marginTop: 4 }, avatar: { width: 42, height: 42, borderRadius: 15, backgroundColor: '#292849', borderColor: '#6552A8', borderWidth: 1, alignItems: 'center', justifyContent: 'center' }, avatarText: { color: '#D9CEFF', fontWeight: '700', fontSize: 16 }, online: { position: 'absolute', width: 9, height: 9, backgroundColor: colors.mint, right: -1, bottom: -1, borderRadius: 5, borderColor: colors.background, borderWidth: 1.5 },
  hero: { borderRadius: 24, padding: 20, overflow: 'hidden', borderWidth: 1, borderColor: '#414573' }, heroGlow: { position: 'absolute', width: 180, height: 180, borderRadius: 90, top: -100, right: -25, backgroundColor: '#7C67F4', opacity: 0.23 }, heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, level: { flexDirection: 'row', gap: 6, alignItems: 'center', backgroundColor: '#11182E88', borderRadius: 30, paddingVertical: 7, paddingHorizontal: 10 }, levelText: { fontSize: 9, color: '#D2C8FF', fontWeight: '700', letterSpacing: 0.8 }, streak: { flexDirection: 'row', gap: 4, alignItems: 'center' }, flame: { fontSize: 17, color: colors.amber }, streakNumber: { color: colors.text, fontWeight: '800', fontSize: 15 }, greeting: { color: colors.text, fontSize: 31, letterSpacing: -1.1, lineHeight: 34, fontWeight: '800', marginTop: 20 }, heroDescription: { color: '#C0C8DD', fontSize: 12, lineHeight: 18, marginTop: 8 }, primaryButton: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#C1B2FF', borderRadius: 13, paddingHorizontal: 15, height: 43, marginTop: 17 }, primaryText: { color: '#17172F', fontWeight: '800', fontSize: 12 }, buttonPressed: { opacity: 0.82, transform: [{ scale: 0.98 }] }, heroFoot: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 17 }, xpHint: { color: '#D0CBF1', fontSize: 9, fontWeight: '700' }, progressLine: { flex: 1, height: 4, borderRadius: 5, backgroundColor: '#FFFFFF28', overflow: 'hidden' }, progressFill: { width: '77%', height: '100%', backgroundColor: colors.blue, borderRadius: 5 }, progressLabel: { color: '#B2BCD1', fontSize: 9, fontWeight: '600' },
  weekCard: { backgroundColor: colors.surface, borderRadius: 19, borderColor: colors.stroke, borderWidth: 1, padding: 15 }, weekTitle: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, weekHeading: { color: colors.text, fontSize: 14, fontWeight: '700' }, weekCaption: { color: colors.muted, fontSize: 10, marginTop: 3 }, streakCopy: { color: colors.amber, fontSize: 11, fontWeight: '700' }, days: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 14 }, day: { alignItems: 'center', gap: 6 }, dayDot: { width: 25, height: 25, borderRadius: 9, borderWidth: 1, borderColor: '#3B4661', alignItems: 'center', justifyContent: 'center' }, dayDone: { backgroundColor: '#7C6CF1', borderColor: '#9B8DFF' }, todayDot: { width: 5, height: 5, backgroundColor: colors.blue, borderRadius: 3 }, dayLabel: { color: '#75819C', fontSize: 9, fontWeight: '600' }, todayLabel: { color: colors.blue },
  section: { gap: 13 }, cards: { gap: 9 }, tip: { flexDirection: 'row', gap: 11, backgroundColor: '#171D31', borderColor: '#343047', borderWidth: 1, borderRadius: 17, padding: 14 }, tipIcon: { width: 32, height: 32, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F6B74C20' }, tipTitle: { color: colors.text, fontSize: 11, fontWeight: '700' }, tipText: { color: colors.muted, fontSize: 10, lineHeight: 15 }, disclaimer: { color: '#68738D', fontSize: 9, textAlign: 'center', marginTop: -10 },
});
