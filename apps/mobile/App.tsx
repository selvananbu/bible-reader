import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Reader } from './src/Reader';
import { MarksProvider } from './src/marks';
import { SettingsProvider } from './src/settings';

export default function App() {
  return (
    <SafeAreaProvider>
      <SettingsProvider>
        <MarksProvider>
          <Reader />
        </MarksProvider>
      </SettingsProvider>
    </SafeAreaProvider>
  );
}
