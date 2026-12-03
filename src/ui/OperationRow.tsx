import { View } from 'react-native';
import type { Operation } from '@/api';
import { Text } from './Text';
import { Card } from './Card';
import { StatusPill } from './StatusPill';
import { Button } from './Button';
import { AmountText } from './AmountText';

const when = (iso: string) => new Date(iso).toLocaleString('es-AR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

export function OperationRow({ op, hidden, onCancel, cancelling }: { op: Operation; hidden: boolean; onCancel?: () => void; cancelling?: boolean }) {
  const canCancel = op.status === 'iniciada' && !!onCancel;
  return (
    <Card padded={false} style={{ marginHorizontal: 16 }} accessibilityLabel={`${op.title}, ${op.status}`}>
      <View style={{ padding: 12, gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <Text variant="title" style={{ flex: 1 }} numberOfLines={1}>
            {op.title}
          </Text>
          <StatusPill status={op.status} />
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <View style={{ gap: 2, flex: 1 }}>
            <Text variant="caption" color="textMuted">
              {when(op.createdAt)} · {op.id}
            </Text>
            {op.quantity && op.price ? (
              <Text variant="caption" color="textMuted">
                {hidden ? '•••' : op.quantity} unid. a {hidden ? '•••••' : op.price}
              </Text>
            ) : null}
            {op.dueDate ? (
              <Text variant="caption" color="textMuted">
                Vence el {op.dueDate.split('-').reverse().join('/')}
              </Text>
            ) : null}
          </View>
          <AmountText value={op.total} currency={op.currency} variant="body" hidden={hidden} />
        </View>
        {op.note ? (
          <Text variant="caption" color={op.status === 'rechazada' ? 'negative' : 'textMuted'}>
            {op.note}
          </Text>
        ) : null}
        {canCancel ? <Button label="Cancelar orden" variant="ghost" loading={cancelling} onPress={onCancel} /> : null}
      </View>
    </Card>
  );
}
