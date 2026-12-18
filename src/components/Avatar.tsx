import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';

interface Props {
  name: string;
  photoUri?: string | null;
  size?: number;
}

export default function Avatar({ name, photoUri, size = 96 }: Props) {
  const { colors } = useTheme();
  const shape = { width: size, height: size, borderRadius: size / 2 };

  if (photoUri) {
    return <Image source={{ uri: photoUri }} style={[shape, { backgroundColor: colors.border }]} />;
  }
  return (
    <View style={[shape, styles.fallback, { backgroundColor: colors.primary }]}>
      <Text style={{ fontSize: size * 0.42, fontWeight: '800', color: colors.onPrimary }}>
        {(name.trim().charAt(0) || '?').toUpperCase()}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: { alignItems: 'center', justifyContent: 'center' },
});
