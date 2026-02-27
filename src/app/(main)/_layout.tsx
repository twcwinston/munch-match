import { Stack } from 'expo-router';
import { COLORS } from '../../lib/theme';

export default function MainLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: COLORS.background },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="home" />
      <Stack.Screen 
        name="swipe" 
        options={{
          animation: 'slide_from_bottom',
        }}
      />
      <Stack.Screen 
        name="match" 
        options={{
          animation: 'fade',
        }}
      />
      <Stack.Screen 
        name="no-match" 
        options={{
          animation: 'fade',
        }}
      />
      <Stack.Screen name="settings" />
    </Stack>
  );
}
