import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { colors } from '../src/theme';
import { ProgressProvider } from '../src/progress/ProgressProvider';

export default function RootLayout() {
  return <ProgressProvider><StatusBar style="light" /><Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background }, animation: 'fade_from_bottom' }}><Stack.Screen name="(tabs)" /><Stack.Screen name="challenge/[id]" options={{ animation: 'slide_from_right' }} /></Stack></ProgressProvider>;
}
