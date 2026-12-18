import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Button from './Button';
import LeafletMap, { LeafletMapHandle } from './LeafletMap';
import { Place } from '../types';
import { Coords, PlaceResult, getCurrentPlace, placeFromCoords, searchPlaces } from '../services/locationService';
import { useTheme } from '../context/ThemeContext';
import { showLocationAlert } from '../utils/locationAlert';
import { Palette, radius, shadow } from '../theme';

interface Props {
  visible: boolean;
  initial: Place | null;
  onClose: () => void;
  onConfirm: (place: Place) => void;
}

export default function LocationPickerModal({ visible, initial, onClose, onConfirm }: Props) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const mapRef = useRef<LeafletMapHandle>(null);

  const [selected, setSelected] = useState<Coords | null>(null);
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<PlaceResult[]>([]);
  const [locating, setLocating] = useState(false);
  const [confirming, setConfirming] = useState(false);



  useEffect(() => {
    if (visible) {
      setSelected(initial ? { latitude: initial.latitude, longitude: initial.longitude } : null);
      setQuery('');
      setResults([]);
    }
  }, [visible, initial]);

  const showPin = (c: Coords, zoom: number) => {
    setSelected(c);
    mapRef.current?.setPin(c, zoom);
  };

  const onSearch = async () => {
    if (!query.trim()) return;
    Keyboard.dismiss();
    setSearching(true);
    setResults([]);
    try {
      const found = await searchPlaces(query.trim());
      if (found.length === 0) {
        Alert.alert('Not found', 'No place matched that name. Try a different spelling, or tap on the map to drop a pin.');
      } else {
        setResults(found);
      }
    } catch {
      Alert.alert('Search failed', 'Check your internet connection, or tap on the map to drop a pin instead.');
    } finally {
      setSearching(false);
    }
  };

  const onChooseResult = (r: PlaceResult) => {
    setResults([]);
    setQuery(r.name);
    showPin({ latitude: r.latitude, longitude: r.longitude }, 16);
  };

  const onUseMyLocation = async () => {
    setLocating(true);
    try {
      const place = await getCurrentPlace();
      showPin({ latitude: place.latitude, longitude: place.longitude }, 15);
    } catch (e) {
      showLocationAlert(e);
    } finally {
      setLocating(false);
    }
  };

  const onDone = async () => {
    if (!selected) return;
    setConfirming(true);
    try {
      onConfirm(await placeFromCoords(selected.latitude, selected.longitude));
    } finally {
      setConfirming(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <Pressable onPress={onClose} hitSlop={12}>
            <Ionicons name="close" size={26} color={colors.text} />
          </Pressable>
          <Text style={styles.title}>Choose location</Text>
          <View style={{ width: 26 }} />
        </View>

        <View style={styles.searchRow}>
          <View style={styles.search}>
            <Ionicons name="search" size={18} color={colors.muted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search a place (e.g. Sigiriya)"
              placeholderTextColor={colors.muted}
              style={styles.input}
              returnKeyType="search"
              onSubmitEditing={onSearch}
            />
          </View>
          <Pressable style={styles.goBtn} onPress={onSearch} disabled={searching}>
            {searching ? (
              <ActivityIndicator color={colors.onPrimary} />
            ) : (
              <Ionicons name="arrow-forward" size={20} color={colors.onPrimary} />
            )}
          </Pressable>
        </View>

        <View style={{ flex: 1 }}>
          <LeafletMap
            ref={mapRef}
            mode="pick"
            initialPin={initial ? { latitude: initial.latitude, longitude: initial.longitude } : null}
            onPick={(c) => {
              Keyboard.dismiss();
              setResults([]);
              setSelected(c);
            }}
          />

          {results.length > 0 && (
            <View style={styles.results}>
              <ScrollView keyboardShouldPersistTaps="handled">
                {results.map((r, i) => (
                  <Pressable
                    key={r.id}
                    onPress={() => onChooseResult(r)}
                    style={[styles.resultRow, i > 0 && styles.resultBorder]}
                  >
                    <Ionicons name="location-outline" size={20} color={colors.primary} />
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text style={styles.resultName} numberOfLines={1}>
                        {r.name}
                      </Text>
                      {!!r.subtitle && (
                        <Text style={styles.resultSub} numberOfLines={1}>
                          {r.subtitle}
                        </Text>
                      )}
                    </View>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          )}

          {!selected && (
            <View style={styles.hint} pointerEvents="none">
              <Text style={styles.hintText}>Tap on the map to drop a pin</Text>
            </View>
          )}

          <Pressable style={styles.myLoc} onPress={onUseMyLocation} disabled={locating} accessibilityLabel="Use my location">
            {locating ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <Ionicons name="locate" size={22} color={colors.primary} />
            )}
          </Pressable>
        </View>

        <View style={styles.footer}>
          <Button title="Use this location" icon="checkmark" onPress={onDone} disabled={!selected} loading={confirming} />
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.bg },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 },
    title: { fontSize: 18, fontWeight: '700', color: colors.text },
    searchRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 10 },
    search: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      height: 46,
      paddingHorizontal: 12,
      backgroundColor: colors.card,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
    },
    input: { flex: 1, marginLeft: 8, fontSize: 15, color: colors.text },
    goBtn: {
      width: 46,
      height: 46,
      marginLeft: 10,
      borderRadius: radius.md,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    hint: { position: 'absolute', top: 12, alignSelf: 'center', backgroundColor: 'rgba(0,0,0,0.7)', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
    hintText: { color: '#fff', fontSize: 13 },
    myLoc: {
      position: 'absolute',
      right: 16,
      bottom: 16,
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: colors.card,
      alignItems: 'center',
      justifyContent: 'center',
      ...shadow,
    },
    results: {
      position: 'absolute',
      top: 8,
      left: 16,
      right: 16,
      maxHeight: 300,
      backgroundColor: colors.card,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      ...shadow,
    },
    resultRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 12 },
    resultBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
    resultName: { fontSize: 15, fontWeight: '600', color: colors.text },
    resultSub: { fontSize: 12, color: colors.muted, marginTop: 2 },
    footer: { padding: 16 },
  });
