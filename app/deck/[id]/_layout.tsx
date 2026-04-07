import { Stack } from 'expo-router';
import { Colors } from '../../../lib/constants';

export default function DeckLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: Colors.surface },
        headerTintColor: Colors.primary,
        headerTitleStyle: { fontWeight: '600' },
        contentStyle: { backgroundColor: Colors.background },
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Deck' }} />
      <Stack.Screen name="flashcards" options={{ title: 'Flashcards', headerShown: false }} />
      <Stack.Screen name="mcq" options={{ title: 'QCM', headerShown: false }} />
      <Stack.Screen name="results" options={{ title: 'Résultats', presentation: 'modal' }} />
    </Stack>
  );
}
