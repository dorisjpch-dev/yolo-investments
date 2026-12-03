import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Banner, EmptyState, Header, Screen, Text } from '@/ui';
import { LEGAL } from '@/features/legalText';
import { useTheme } from '@/theme/ThemeProvider';

export default function Legal() {
  const { doc } = useLocalSearchParams<{ doc: string }>();
  const { colors } = useTheme();
  const d = LEGAL[doc];
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title={d?.title ?? 'Documento'} />
      <Screen contentContainerStyle={{ paddingTop: 8 }}>
        {d ? (
          <View style={{ paddingHorizontal: 16, gap: 16 }}>
            <Text variant="caption" color="textMuted">
              {d.updated}
            </Text>
            <Banner tone="warning">Este texto es un borrador. Tiene que revisarlo un profesional legal antes de publicar la app.</Banner>
            {d.sections.map((s) => (
              <View key={s.heading} style={{ gap: 4 }}>
                <Text variant="title" accessibilityRole="header">
                  {s.heading}
                </Text>
                <Text color="textMuted">{s.body}</Text>
              </View>
            ))}
          </View>
        ) : (
          <EmptyState title="No encontramos el documento" body="Volvé atrás e intentá de nuevo." />
        )}
      </Screen>
    </View>
  );
}
