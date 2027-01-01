import { setThemeMode, useThemeMode, type ThemeMode } from './themeMode';
import { Choice } from './ui';

/** Light, dark or as the device is set. Also offered before signing in. */
export const ThemeChoice = () => <Choice<ThemeMode> label="Theme" value={useThemeMode()} onChange={setThemeMode} options={[['auto', 'System'], ['light', 'Light'], ['dark', 'Dark']]} />;
