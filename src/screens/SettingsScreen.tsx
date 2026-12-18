import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeMode, useTheme } from '../context/ThemeContext';
import { Palette, radius, shadow } from '../theme';

const OPTIONS: { key: ThemeMode; label: string; desc: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: 'light', label: 'Light', desc: 'Always use the light theme', icon: 'sunny-outline' },
  { key: 'dark', label: 'Dark', desc: 'Easier on the eyes at night', icon: 'moon-outline' },
  { key: 'system', label: 'System default', desc: 'Match your phone settings', icon: 'phone-portrait-outline' },
];

export default function SettingsScreen() {
  const { colors, mode, setMode } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.container}>
      <Text style={styles.section}>APPEARANCE</Text>
      <View style={styles.group}>
        {OPTIONS.map((o, i) => {
          const selected = mode === o.key;
          return (
            <Pressable
              key={o.key}
              onPress={() => setMode(o.key)}
              style={[styles.row, i > 0 && styles.rowBorder]}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
            >
              <View style={[styles.iconBox, selected && { backgroundColor: colors.primary }]}>
                <Ionicons name={o.icon} size={20} color={selected ? colors.onPrimary : colors.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.label}>{o.label}</Text>
                <Text style={styles.desc}>{o.desc}</Text>
              </View>
              <Ionicons
                name={selected ? 'checkmark-circle' : 'ellipse-outline'}
                size={24}
                color={selected ? colors.primary : colors.border}
              />
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    container: { padding: 16 },
    section: { fontSize: 12, fontWeight: '700', color: colors.muted, marginBottom: 8, marginLeft: 4, letterSpacing: 0.8 },
    group: { backgroundColor: colors.card, borderRadius: radius.md, overflow: 'hidden', ...shadow },
    row: { flexDirection: 'row', alignItems: 'center', padding: 14 },
    rowBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
    iconBox: {
      width: 38,
      height: 38,
      borderRadius: 10,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    label: { fontSize: 16, fontWeight: '600', color: colors.text },
    desc: { fontSize: 12, color: colors.muted, marginTop: 2 },
  });
