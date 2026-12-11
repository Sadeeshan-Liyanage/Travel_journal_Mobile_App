import React, { useCallback, useMemo, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { CompositeScreenProps } from '@react-navigation/native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList, TabParamList } from '../navigation/types';
import { useEntries } from '../context/EntriesContext';
import EmptyState from '../components/EmptyState';
import Loading from '../components/Loading';
import { colors, shadow } from '../theme';

type Props = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, 'Map'>,
  NativeStackScreenProps<RootStackParamList>
>;

export default function MapScreen({ navigation }: Props) {
  const { entries, loading } = useEntries();
  const webViewRef = useRef<WebView>(null);

  const pinned = useMemo(() => entries.filter((e) => e.place), [entries]);

  const markersData = useMemo(
    () =>
      pinned.map((e) => ({
        id: e.id,
        lat: e.place!.latitude,
        lng: e.place!.longitude,
        title: e.title,
        address: e.place!.address ?? '',
      })),
    [pinned],
  );

  const fitAll = useCallback(() => {
    webViewRef.current?.injectJavaScript('fitAllMarkers(); true;');
  }, []);

  const handleMessage = useCallback(
    (event: WebViewMessageEvent) => {
      try {
        const msg = JSON.parse(event.nativeEvent.data);
        if (msg.type === 'OPEN_ENTRY' && msg.id) {
          navigation.navigate('EntryDetail', { id: msg.id });
        }
      } catch {
      
        
      }
    },
    [navigation],
  );

  const mapHtml = useMemo(() => {
    const serialized = JSON.stringify(markersData);
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
          <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
          <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
          <style>
            html, body, #map { margin: 0; padding: 0; height: 100%; width: 100%; }
            .popup-btn {
              display: inline-block;
              margin-top: 6px;
              padding: 4px 10px;
              background: #2563eb;
              color: #fff;
              border-radius: 6px;
              font-size: 12px;
              font-weight: 600;
              text-decoration: none;
              cursor: pointer;
            }
          </style>
        </head>
        <body>
          <div id="map"></div>
          <script>
            const markers = ${serialized};
            const initial = markers.length ? [markers[0].lat, markers[0].lng] : [7.8731, 80.7718];
            const map = L.map('map', { zoomControl: false }).setView(initial, 10);

            L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
              maxZoom: 19,
              attribution: '© OpenStreetMap contributors'
            }).addTo(map);

            const bounds = [];

            function escapeHtml(str) {
              return String(str)
                .replace(/&/g, '&')
                .replace(/</g, '<')
                .replace(/>/g, '>')
                .replace(/"/g, '"');
            }

            function openEntry(id) {
              window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'OPEN_ENTRY', id }));
            }

            markers.forEach((m) => {
              bounds.push([m.lat, m.lng]);
              const marker = L.marker([m.lat, m.lng]).addTo(map);
              const addrHtml = m.address ? '<div style="color:#555;font-size:12px;margin-top:2px;">' + escapeHtml(m.address) + '</div>' : '';
              const popupHtml =
                '<div style="font-family:sans-serif;min-width:140px;">' +
                '<strong style="font-size:14px;">' + escapeHtml(m.title) + '</strong>' +
                addrHtml +
                '<div class="popup-btn" onclick="openEntry(\\'' + escapeHtml(m.id) + '\\')">View Memory</div>' +
                '</div>';
              marker.bindPopup(popupHtml);
            });

            function fitAllMarkers() {
              if (bounds.length === 1) {
                map.setView(bounds[0], 13);
              } else if (bounds.length > 1) {
                map.fitBounds(bounds, { padding: [70, 70] });
              }
            }

            fitAllMarkers();
          </script>
        </body>
      </html>
    `;
  }, [markersData]);

  if (loading) return <Loading />;

  if (pinned.length === 0) {
    return (
      <View style={styles.center}>
        <EmptyState
          icon="map-outline"
          title="No pinned places yet"
          message="Pin your location when you add an entry and it will show up here."
        />
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <WebView
        ref={webViewRef}
        style={StyleSheet.absoluteFill}
        originWhitelist={['*']}
        source={{ html: mapHtml }}
        onMessage={handleMessage}
        javaScriptEnabled
        domStorageEnabled
      />

      <View style={styles.badge}>
        <Text style={styles.badgeText}>
          {pinned.length} {pinned.length === 1 ? 'place' : 'places'}
        </Text>
      </View>
      <Pressable style={styles.fit} onPress={fitAll} accessibilityLabel="Show all places">
        <Ionicons name="scan-outline" size={22} color={colors.primary} />
      </Pressable>
    </View>
  );
}



const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', backgroundColor: colors.bg },
  badge: {
    position: 'absolute',
    top: 16,
    alignSelf: 'center',
    backgroundColor: colors.card,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    ...shadow,
  },
  badgeText: { fontWeight: '700', color: colors.text },
  fit: {
    position: 'absolute',
    right: 16,
    bottom: 24,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
  },
});



