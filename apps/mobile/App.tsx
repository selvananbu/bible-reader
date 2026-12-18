import { NotoSansTamil_400Regular, NotoSansTamil_600SemiBold, useFonts } from '@expo-google-fonts/noto-sans-tamil';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { MarksProvider } from './src/marks';
import { ChromeProvider } from './src/chrome';
import { NavProvider } from './src/nav';
import { SettingsProvider } from './src/settings';
import { Shell } from './src/Shell';

export default function App() {
  // Tamil font loads in the background; text shows in the system font until it's ready (no blank screen).
  useFonts({ NotoSansTamil_400Regular, NotoSansTamil_600SemiBold });
  return (
    <SafeAreaProvider>
      <SettingsProvider>
        <MarksProvider>
          <NavProvider>
            <ChromeProvider>
              <Shell />
            </ChromeProvider>
          </NavProvider>
        </MarksProvider>
      </SettingsProvider>
    </SafeAreaProvider>
  );
}
