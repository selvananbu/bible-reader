import { SafeAreaProvider } from 'react-native-safe-area-context';
import { MarksProvider } from './src/marks';
import { NavProvider } from './src/nav';
import { SettingsProvider } from './src/settings';
import { Shell } from './src/Shell';

export default function App() {
  return (
    <SafeAreaProvider>
      <SettingsProvider>
        <MarksProvider>
          <NavProvider>
            <Shell />
          </NavProvider>
        </MarksProvider>
      </SettingsProvider>
    </SafeAreaProvider>
  );
}
