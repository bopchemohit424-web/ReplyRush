import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colors } from '../theme';
export function SectionTitle({ title, action, onAction, style }: { title: string; action?: string; onAction?: () => void; style?: ViewStyle }) { return <View style={[styles.row, style]}><Text style={styles.title}>{title}</Text>{action ? <Pressable accessibilityRole="button" onPress={onAction} hitSlop={8}><Text style={styles.action}>{action}</Text></Pressable> : null}</View>; }
const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, title: { color: colors.text, fontSize: 18, fontWeight: '700', letterSpacing: -0.3 }, action: { color: colors.lilac, fontWeight: '600', fontSize: 12 } });
