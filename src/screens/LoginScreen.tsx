import React, { useState, useMemo } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthStackParamList } from '../navigation/types';
import { useAuth } from '../context/AuthContext';
import Button from '../components/Button';
import Input from '../components/Input';
import { Palette } from '../theme';
import { useTheme } from '../context/ThemeContext';
import { isValidEmail } from '../utils/format';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export default function LoginScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { login, busy, error, clearError, resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState(false);

  const emailError = touched && !isValidEmail(email) ? 'Enter a valid email' : null;
  const passError = touched && password.length < 6 ? 'At least 6 characters' : null;

  const onSubmit = () => {
    setTouched(true);
    if (!isValidEmail(email) || password.length < 6) return;
    login(email, password);
  };

  const onForgot = async () => {
    if (!isValidEmail(email)) {
      setTouched(true);
      return;
    }
    const ok = await resetPassword(email);
    if (ok) Alert.alert('Email sent', 'Check your inbox for the password reset link.');
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={styles.logo}>
            <Ionicons name="earth" size={44} color={colors.onPrimary} />
          </View>
          <Text style={styles.title}>Travel Journal</Text>
          <Text style={styles.subtitle}>Capture places, photos and memories.</Text>

          <View style={{ marginTop: 32 }}>
            <Input
              label="Email"
              value={email}
              onChangeText={(t) => {
                setEmail(t);
                clearError();
              }}
              keyboardType="email-address"
              autoComplete="email"
              placeholder="you@example.com"
              error={emailError}
            />
            <Input
              label="Password"
              value={password}
              onChangeText={(t) => {
                setPassword(t);
                clearError();
              }}
              isPassword
              placeholder="••••••••"
              error={passError}
            />
            {!!error && <Text style={styles.error}>{error}</Text>}

            <Pressable onPress={onForgot} style={{ alignSelf: 'flex-end', marginBottom: 16 }}>
              <Text style={styles.link}>Forgot password?</Text>
            </Pressable>

            <Button title="Log in" onPress={onSubmit} loading={busy} />
          </View>

          <View style={styles.footer}>
            <Text style={{ color: colors.muted }}>New here? </Text>
            <Pressable
              onPress={() => {
                clearError();
                navigation.navigate('Register');
              }}
            >
              <Text style={styles.link}>Create an account</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  logo: {
    width: 84,
    height: 84,
    borderRadius: 24,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  title: { fontSize: 28, fontWeight: '800', color: colors.text, textAlign: 'center', marginTop: 16 },
  subtitle: { fontSize: 14, color: colors.muted, textAlign: 'center', marginTop: 4 },
  error: { color: colors.danger, marginBottom: 8, textAlign: 'center' },
  link: { color: colors.primary, fontWeight: '600' },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 28 },
});
