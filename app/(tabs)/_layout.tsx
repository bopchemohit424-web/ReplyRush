import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../src/theme';

const icons = { index: 'home', practice: 'flash', progress: 'stats-chart', profile: 'person-circle' } as const;
export default function TabLayout() {
  return <Tabs screenOptions={({ route }) => ({ headerShown: false, tabBarActiveTintColor: colors.lilac, tabBarInactiveTintColor: colors.muted, tabBarStyle: { backgroundColor: '#10172B', borderTopColor: '#202A43', height: 76, paddingTop: 10, paddingBottom: 13 }, tabBarLabelStyle: { fontSize: 10, fontWeight: '600' }, tabBarIcon: ({ color, size }) => <Ionicons name={icons[route.name as keyof typeof icons] as never} size={size} color={String(color)} /> })}>
    <Tabs.Screen name="index" options={{ title: 'Home' }} /><Tabs.Screen name="practice" options={{ title: 'Practice' }} /><Tabs.Screen name="progress" options={{ title: 'Progress' }} /><Tabs.Screen name="profile" options={{ title: 'Profile' }} />
  </Tabs>;
}
