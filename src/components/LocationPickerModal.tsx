import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {ActivityIndicator, Alert,Keyboard,Modal,Pressable,StyleSheet,Text, TextInput, View,} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import Button from './Button';
import { Place } from '../types';
import { Coords, getCurrentPlace, placeFromCoords, searchPlace } from '../services/locationService';
import { colors, radius, shadow } from '../theme';

interface Props {
  visible: boolean;
  initial: Place | null;
  onClose: () => void;
  onConfirm: (place: Place) => void;
}

const DEFAULT_COORDS: Coords = { latitude: 7.8731, longitude: 80.7718 };

export default function LocationPickerModal({ visible, initial, onClose, onConfirm }: Props) {
  const webViewRef = useRef<WebView>(null);
  const mapReadyRef = useRef(false);

  const [selected, setSelected] = useState<Coords | null>(null);
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const startCoords = initial
    ? { latitude: initial.latitude, longitude: initial.longitude }
    : DEFAULT_COORDS;

  const sendPinToMap = useCallback((coords: Coords | null, zoomLevel = 14) => {
    if (!webViewRef.current || !mapReadyRef.current) return;
    if (coords) {
      const js = `
        window.setPin(${coords.latitude}, ${coords.longitude}, ${zoomLevel}, true);
        true;
      `;
      webViewRef.current.injectJavaScript(js);
    } else {
      webViewRef.current.injectJavaScript('window.clearPin && window.clearPin(); true;');
    }
  }, []);




  useEffect(() => {
    if (visible) {
      mapReadyRef.current = false;
      const nextSelected = initial
        ? { latitude: initial.latitude, longitude: initial.longitude }
        : null;
      setSelected(nextSelected);
      setQuery('');
    }
  }, [visible, initial]);

  const moveTo = (c: Coords, zoomLevel = 14) => {
    sendPinToMap(c, zoomLevel);
  };

  const onSearch = async () => {
    if (!query.trim()) return;
    Keyboard.dismiss();
    setSearching(true);
    try {
      const found = await searchPlace(query.trim());
      if (!found) {
        Alert.alert('Not found', 'Could not find that place. Try a different name or tap on the map.');
      } else {
        setSelected(found);
        moveTo(found, 14);
      }
    } catch {
      Alert.alert('Search failed', 'Check your internet connection or tap on the map instead.');
    } finally {
      setSearching(false);
    }
  };

  const onUseMyLocation = async () => {
    setLocating(true);
    try {
      const place = await getCurrentPlace();
      const c = { latitude: place.latitude, longitude: place.longitude };
      setSelected(c);
      moveTo(c, 15);
    } catch (e) {
      Alert.alert('Location', e instanceof Error ? e.message : 'Could not get your location.');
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

  const handleWebViewMessage = useCallback((event: WebViewMessageEvent) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'MAP_READY') {
        mapReadyRef.current = true;
        if (initial) {
          const initCoords = { latitude: initial.latitude, longitude: initial.longitude };
          webViewRef.current?.injectJavaScript(
            `window.setPin(${initCoords.latitude}, ${initCoords.longitude}, 14, true); true;`,
          );
        }
      } else if (
        data.type === 'MAP_PRESS' &&
        typeof data.latitude === 'number' &&
        typeof data.longitude === 'number'
      ) {
        Keyboard.dismiss();
        setSelected({ latitude: data.latitude, longitude: data.longitude });
      }
    } catch {
      
      

    }
  }, [initial]);

  const mapHtml = useMemo(() => {
    const initialZoom = initial ? 14 : 8;
    const hasInitialPin = Boolean(initial);

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
          <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
          <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
          <style>
            html, body, #map {
              margin: 0;
              padding: 0;
              height: 100%;
              width: 100%;
            }
          </style>
        </head>
        <body>
          <div id="map"></div>
          <script>
            const map = L.map('map', { zoomControl: false }).setView(
              [${startCoords.latitude}, ${startCoords.longitude}],
              ${initialZoom}
            );

            L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
              maxZoom: 19,
              attribution: '© OpenStreetMap contributors'
            }).addTo(map);

            let marker = ${
              hasInitialPin
                ? `L.marker([${startCoords.latitude}, ${startCoords.longitude}]).addTo(map)`
                : 'null'
            };

            function postToRN(payload) {
              if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
                window.ReactNativeWebView.postMessage(JSON.stringify(payload));
              }
            }

            window.setPin = function(lat, lng, zoom, shouldPan) {
              if (marker) {
                marker.setLatLng([lat, lng]);
              } else {
                marker = L.marker([lat, lng]).addTo(map);
              }
              if (shouldPan) {
                map.setView([lat, lng], zoom || map.getZoom(), { animate: true });
              }
            };

            window.clearPin = function() {
              if (marker) {
                map.removeLayer(marker);
                marker = null;
              }
            };

            map.on('click', function(e) {
              const { lat, lng } = e.latlng;
              window.setPin(lat, lng, map.getZoom(), false);
              postToRN({ type: 'MAP_PRESS', latitude: lat, longitude: lng });
            });

            postToRN({ type: 'MAP_READY' });
          </script>
        </body>
      </html>
    `;
  }, [visible]);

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
              <ActivityIndicator color="#fff" />
            ) : (
              <Ionicons name="arrow-forward" size={20} color="#fff" />
            )}
          </Pressable>
        </View>

        <View style={{ flex: 1 }}>
          <WebView
            ref={webViewRef}
            style={StyleSheet.absoluteFill}
            originWhitelist={['*']}
            source={{ html: mapHtml }}
            onMessage={handleWebViewMessage}
            javaScriptEnabled
            domStorageEnabled
          />

          {!selected && (
            <View style={styles.hint} pointerEvents="none">
              <Text style={styles.hintText}>Tap on the map to drop a pin</Text>
            </View>
          )}

          <Pressable
            style={styles.myLoc}
            onPress={onUseMyLocation}
            disabled={locating}
            accessibilityLabel="Use my location"
          >
            {locating ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <Ionicons name="locate" size={22} color={colors.primary} />
            )}
          </Pressable>
        </View>

        <View style={styles.footer}>
          <Button
            title="Use this location"
            icon="checkmark"
            onPress={onDone}
            disabled={!selected}
            loading={confirming}
          />
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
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
  hint: {
    position: 'absolute',
    top: 12,
    alignSelf: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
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
  footer: { padding: 16 },
});



