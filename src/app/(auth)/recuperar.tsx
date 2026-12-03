import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Banner, Button, FooterBar, Header, Screen, Text, TextField } from '@/ui';
import { useTheme } from '@/theme/ThemeProvider';
import { BROKER } from '@/config/broker';
import { openBroker } from '@/lib/openBroker';

// Recuperar la contraseña la gestiona el broker: yolo-investments no tiene acceso a tus credenciales ni envía correos por él.

export default function Recuperar() {
  const { colors } = useTheme();
  const router = useRouter();
  const [user, setUser] = useState('');

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Recuperar contraseña" />
      <Screen contentContainerStyle={{ paddingTop: 8 }}>
        <View style={{ paddingHorizontal: 16, gap: 16 }}>
          <Banner>Por seguridad, la contraseña de tu cuenta se cambia en el sitio de tu broker. yolo-investments no la recibe ni la guarda.</Banner>
          <TextField label="Usuario o e-mail" value={user} onChangeText={setUser} autoCapitalize="none" keyboardType="email-address" autoComplete="username" />
          <Text variant="caption" color="textSubtle">
            Te vamos a llevar al sitio oficial de tu broker, donde podés elegir la opción de recuperar contraseña.
          </Text>
        </View>
      </Screen>
      <FooterBar>
        <Button label="Ir al sitio de mi broker" large onPress={() => openBroker(BROKER.siteUrl)} />
        <Button label="Volver a ingresar" variant="ghost" onPress={() => router.back()} />
      </FooterBar>
    </View>
  );
}
