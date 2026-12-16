import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Reader } from './src/Reader';
import { SettingsProvider } from './src/settings';

export default function App() {
  return (
    <SafeAreaProvider>
      <SettingsProvider>
        <Reader />
      </SettingsProvider>
    </SafeAreaProvider>
  );
}
