import { Tabs } from 'expo-router';
import { View } from 'react-native';
import { TabBar } from '@/components/TabBar';
import { useTheme } from '@/providers/ThemeProvider';

export default function TabsLayout() {
  const { c } = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Tabs tabBar={() => null} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.bg }, animation: 'fade' }}>
        <Tabs.Screen name="index" />
        <Tabs.Screen name="players" />
        <Tabs.Screen name="sessions" />
        <Tabs.Screen name="stats" />
        <Tabs.Screen name="records" />
      </Tabs>
      <TabBar />
    </View>
  );
}
