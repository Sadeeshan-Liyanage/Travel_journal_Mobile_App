import React, { useState, useMemo } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthStackParamList } from '../navigation/types';
import { useAuth } from '../context/AuthContext';
import Button from '../components/Button';
import Input from '../components/Input';
import { Palette } from '../theme';
import { useTheme } from '../context/ThemeContext';
import { isValidEmail } from '../utils/format';

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;

export default function RegisterScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { register, busy, error, clearError } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [touched, setTouched] = useState(false);

  const nameError = touched && name.trim().length < 2 ? 'Enter your name' : null;
  const emailError = touched && !isValidEmail(email) ? 'Enter a valid email' : null;
  const passError = touched && password.length < 6 ? 'At least 6 characters' : null;
  const confirmError = touched && confirm !== password ? 'Passwords do not match' : null;

  const onSubmit = () => {
    setTouched(true);
    if (name.trim().length < 2 || !isValidEmail(email) || password.length < 6 || confirm !== password) return;
    register(name, email, password);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>Create account</Text>
          <Text style={styles.subtitle}>Start your travel journal in a minute.</Text>

          <View style={{ marginTop: 28 }}>
            <Input label="Name" value={name} onChangeText={setName} autoCapitalize="words" placeholder="Your name" error={nameError} />
            <Input
              label="Email"
              value={email}
              onChangeText={(t) => {
                setEmail(t);
                clearError();
              }}
              keyboardType="email-address"
              placeholder="you@example.com"
              error={emailError}
            />
            <Input label="Password" value={password} onChangeText={setPassword} isPassword placeholder="Min. 6 characters" error={passError} />
            <Input label="Confirm password" value={confirm} onChangeText={setConfirm} isPassword placeholder="Repeat password" error={confirmError} />
            {!!error && <Text style={styles.error}>{error}</Text>}
            <Button title="Sign up" onPress={onSubmit} loading={busy} style={{ marginTop: 8 }} />
          </View>

          <View style={styles.footer}>
            <Text style={{ color: colors.muted }}>Already have an account? </Text>
            <Pressable onPress={() => navigation.goBack()}>
              <Text style={styles.link}>Log in</Text>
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
  title: { fontSize: 28, fontWeight: '800', color: colors.text },
  subtitle: { fontSize: 14, color: colors.muted, marginTop: 4 },
  error: { color: colors.danger, marginBottom: 8, textAlign: 'center' },
  link: { color: colors.primary, fontWeight: '600' },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 28 },
});
