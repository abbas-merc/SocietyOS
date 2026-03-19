import { Stack } from 'expo-router';

export default function SocietyLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="issues" options={{ href: null }} />
      <Stack.Screen name="parking" options={{ href: null }} />
    </Stack>
  );
}
