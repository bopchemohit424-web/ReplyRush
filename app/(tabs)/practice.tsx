import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { PracticeCard } from '../../src/components/PracticeCard';
import { Screen } from '../../src/components/Screen';
import { challenges } from '../../src/data/challenges';
import { colors } from '../../src/theme';
export default function PracticeScreen() { const router = useRouter(); return <Screen><View style={styles.heading}><Text style={styles.kicker}>YOUR DAILY REPS</Text><Text style={styles.title}>Practice</Text><Text style={styles.caption}>Choose a real-life moment and try a response in your own words.</Text></View><View style={styles.list}>{challenges.map(item => <PracticeCard key={item.id} item={item} onPress={() => router.push({ pathname: '/challenge/[id]', params: { id: item.id } })} />)}</View><Text style={styles.note}>Every scenario is a short practice round. You can respond in your own style.</Text></Screen>; }
const styles = StyleSheet.create({ heading: { gap: 8, marginBottom: 2 }, kicker: { color: colors.lilac, fontSize: 9, letterSpacing: 1.5, fontWeight: '700' }, title: { color: colors.text, fontSize: 30, letterSpacing: -0.8, fontWeight: '800' }, caption: { color: colors.muted, fontSize: 13, lineHeight: 19 }, list: { gap: 10 }, note: { color: '#77839C', fontSize: 10, lineHeight: 15, textAlign: 'center', marginTop: -8 } });
