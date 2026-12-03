import { RefreshControl, ScrollView, View, type ScrollViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeProvider';

interface Props extends ScrollViewProps {
  scroll?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
}

export function Screen({ scroll = true, refreshing, onRefresh, children, contentContainerStyle, ...rest }: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  if (!scroll) {
    return <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top }}>{children}</View>;
  }
  return (
    <ScrollView
      {...rest}
      refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.accent} /> : undefined}
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={[{ paddingTop: insets.top + 8, paddingBottom: 56, gap: 16 }, contentContainerStyle]}
    >
      {children}
    </ScrollView>
  );
}
