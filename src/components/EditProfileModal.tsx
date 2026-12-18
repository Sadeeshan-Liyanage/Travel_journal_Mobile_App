import React, { useEffect, useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Button from './Button';
import Input from './Input';
import { useProfile } from '../context/ProfileContext';
import { useTheme } from '../context/ThemeContext';
import { Palette } from '../theme';

interface Props {
  visible: boolean;
  onClose: () => void;
}

export default function EditProfileModal({ visible, onClose }: Props) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { profile, displayName, updateProfile } = useProfile();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [bio, setBio] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);


  useEffect(() => {
    if (visible) {
      setFullName(profile?.fullName || displayName);
      setPhone(profile?.phone ?? '');
      setBio(profile?.bio ?? '');
      setNameError(null);
    }
  }, [visible, profile, displayName]);

  const onSave = async () => {
    if (fullName.trim().length < 2) {
      setNameError('Enter your full name');
      return;
    }
    setSaving(true);
    try {
      await updateProfile({ fullName: fullName.trim(), phone: phone.trim(), bio: bio.trim() });
      onClose();
    } catch {
      Alert.alert(
        'Could not save',
        'Check your internet connection. If it keeps happening, publish the latest firestore.rules in Firebase.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <Pressable onPress={onClose} hitSlop={12}>
            <Ionicons name="close" size={26} color={colors.text} />
          </Pressable>
          <Text style={styles.title}>Edit profile</Text>
          <View style={{ width: 26 }} />
        </View>

        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
            <Input
              label="Full name"
              value={fullName}
              onChangeText={(t) => {
                setFullName(t);
                setNameError(null);
              }}
              autoCapitalize="words"
              placeholder="Your full name"
              error={nameError}
              maxLength={60}
            />
            <Input
              label="Phone (optional)"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              placeholder="+94 77 123 4567"
              maxLength={20}
            />
            <Input
              label="About you (optional)"
              value={bio}
              onChangeText={setBio}
              autoCapitalize="sentences"
              placeholder="Love exploring new places..."
              multiline
              textAlignVertical="top"
              maxLength={120}
              style={{ minHeight: 90, paddingTop: 12 }}
            />
            <Text style={styles.counter}>{bio.length}/120</Text>

            <Button title="Save changes" onPress={onSave} loading={saving} style={{ marginTop: 8 }} />
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.bg },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 },
    title: { fontSize: 18, fontWeight: '700', color: colors.text },
    body: { padding: 16, paddingBottom: 40 },
    counter: { alignSelf: 'flex-end', fontSize: 12, color: colors.muted, marginTop: -8, marginBottom: 8 },
  });
