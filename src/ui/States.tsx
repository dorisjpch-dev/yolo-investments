import { View } from 'react-native';
import { Text } from './Text';
import { Button } from './Button';

export function EmptyState({ title, body, action, onAction }: { title: string; body: string; action?: string; onAction?: () => void }) {
  return (
    <View style={{ alignItems: 'center', padding: 32, gap: 8 }}>
      <Text variant="title" align="center">
        {title}
      </Text>
      <Text color="textMuted" align="center">
        {body}
      </Text>
      {action && onAction ? (
        <View style={{ marginTop: 8, alignSelf: 'stretch' }}>
          <Button label={action} variant="secondary" onPress={onAction} />
        </View>
      ) : null}
    </View>
  );
}

export function ErrorState({ message, traceId, onRetry }: { message: string; traceId?: string; onRetry: () => void }) {
  return (
    <View style={{ alignItems: 'center', padding: 32, gap: 8 }} accessibilityLiveRegion="polite">
      <Text variant="title" align="center">
        Algo salió mal
      </Text>
      <Text color="textMuted" align="center">
        {message}
      </Text>
      {traceId ? (
        <Text variant="caption" color="textSubtle" selectable>
          Código de soporte: {traceId}
        </Text>
      ) : null}
      <View style={{ marginTop: 8, alignSelf: 'stretch' }}>
        <Button label="Reintentar" variant="secondary" onPress={onRetry} />
      </View>
    </View>
  );
}
