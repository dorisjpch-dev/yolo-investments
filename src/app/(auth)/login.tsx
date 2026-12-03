import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronLeft, Eye, EyeOff, Fingerprint, Lock, User } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, IconButton, Text, TextField } from '@/ui';
import { Wordmark } from '@/ui/Wordmark';
import { useTheme } from '@/theme/ThemeProvider';
import { api, ApiError } from '@/api';
import { useSession } from '@/lib/session';
import { confirmIdentity } from '@/lib/biometrics';
import { hasStoredSession, saveSession } from '@/api/tokenStore';

export default function Login() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const signIn = useSession((s) => s.signIn);
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();
  const [touched, setTouched] = useState(false);
  const [canUseBiometrics, setCanUseBiometrics] = useState(false);

  useEffect(() => {
    hasStoredSession().then(setCanUseBiometrics);
  }, []);

  const missing = !user.trim() ? 'Escribí tu usuario o e-mail.' : pass.length < 4 ? 'Escribí tu contraseña.' : undefined;

  const submit = async () => {
    setTouched(true);
    if (missing) return;
    setLoading(true);
    setError(undefined);
    try {
      const session = await api.login(user.trim(), pass);
      await saveSession(session);
      signIn();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'No pudimos conectarnos. Probá de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  const withBiometrics = async () => {
    if (await confirmIdentity('Ingresá a yolo-investments')) signIn();
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top + 4, paddingBottom: insets.bottom + 24, paddingHorizontal: 16, gap: 20 }}>
        <View style={{ marginLeft: -12 }}>
          <IconButton label="Volver" onPress={() => router.back()}>
            <ChevronLeft color={colors.text} size={26} />
          </IconButton>
        </View>
        <Text variant="heading">Ingresá a tu cuenta</Text>

        <TextField
          label="Usuario o e-mail"
          leading={<User size={18} color={colors.text} />}
          value={user}
          onChangeText={setUser}
          autoCapitalize="none"
          autoComplete="username"
          textContentType="username"
          keyboardType="email-address"
          returnKeyType="next"
          error={touched && !user.trim() ? 'Escribí tu usuario o e-mail.' : undefined}
        />
        <TextField
          label="Contraseña"
          leading={<Lock size={18} color={colors.text} />}
          value={pass}
          onChangeText={setPass}
          secureTextEntry={!show}
          autoComplete="current-password"
          textContentType="password"
          placeholder="Tu contraseña"
          returnKeyType="go"
          onSubmitEditing={submit}
          error={touched && user.trim() && pass.length < 4 ? 'Escribí tu contraseña.' : undefined}
          trailing={
            <IconButton label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'} onPress={() => setShow((s) => !s)}>
              {show ? <EyeOff size={20} color={colors.textMuted} /> : <Eye size={20} color={colors.textMuted} />}
            </IconButton>
          }
        />

        {error ? (
          <Text color="negative" accessibilityLiveRegion="polite">
            {error}
          </Text>
        ) : null}

        <Button label="Ingresar" large loading={loading} onPress={submit} hint={missing} />
        {canUseBiometrics ? (
          <Button label="Ingresar con huella o rostro" variant="ghost" large icon={<Fingerprint size={20} color={colors.accent} />} onPress={withBiometrics} />
        ) : null}
        <Button label="Olvidé mi contraseña" variant="ghost" onPress={() => router.push('/recuperar')} />

        <View style={{ alignItems: 'center', gap: 4, marginTop: 24 }}>
          <Wordmark size={40} withText={false} />
          <Text variant="caption" color="textSubtle" align="center">
            yolo-investments es una aplicación independiente que se conecta a la API pública de tu broker. © {new Date().getFullYear()}
          </Text>
          <View style={{ flexDirection: 'row', gap: 4 }}>
            <Button label="Términos" variant="ghost" onPress={() => router.push('/legal/terminos')} />
            <Button label="Privacidad" variant="ghost" onPress={() => router.push('/legal/privacidad')} />
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
