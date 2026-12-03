import { Eye, EyeOff } from 'lucide-react-native';
import { IconButton } from '@/ui';
import { usePrefs } from '@/lib/prefs';
import { useTheme } from '@/theme/ThemeProvider';

export function HideToggle() {
  const { colors } = useTheme();
  const hidden = usePrefs((s) => s.hideBalances);
  const toggle = usePrefs((s) => s.toggleHideBalances);
  return (
    <IconButton label={hidden ? 'Mostrar montos' : 'Ocultar montos'} onPress={toggle}>
      {hidden ? <EyeOff size={22} color={colors.accent} /> : <Eye size={22} color={colors.accent} />}
    </IconButton>
  );
}
