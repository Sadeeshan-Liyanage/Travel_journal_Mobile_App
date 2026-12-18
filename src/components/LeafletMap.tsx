import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { useTheme } from '../context/ThemeContext';
import { Palette } from '../theme';
import { Coords } from '../services/locationService';




export interface MapMarker {
  id: string;
  latitude: number;
  longitude: number;
  title: string;
  subtitle?: string;
}

export interface LeafletMapHandle {
  setPin: (c: Coords, zoom?: number) => void;
  clearPin: () => void;
  fitAll: () => void;
}

interface Props {

  mode: 'view' | 'pick';
  markers?: MapMarker[];
  initialPin?: Coords | null;
  onPick?: (c: Coords) => void;
  onOpenMarker?: (id: string) => void;
  style?: StyleProp<ViewStyle>;
}


const PIN_COLOR = '#2563EB';

const DEFAULT_CENTER: Coords = { latitude: 7.8731, longitude: 80.7718 }; // Sri Lanka


const safeJson = (value: unknown) =>
  JSON.stringify(value).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

function buildHtml(mode: 'view' | 'pick', isDark: boolean, c: Palette) {
  const tiles = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

  return `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
<meta name="referrer" content="origin" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>
  html, body, #map { margin: 0; padding: 0; height: 100%; width: 100%; background: ${c.bg}; }
  .leaflet-container { font-family: -apple-system, Roboto, sans-serif; background: ${c.bg}; }
  .leaflet-popup-content-wrapper, .leaflet-popup-tip { background: ${c.card}; color: ${c.text}; }
  .leaflet-popup-content { margin: 12px 14px; }
  .leaflet-control-attribution { background: ${isDark ? 'rgba(15,20,23,0.75)' : 'rgba(255,255,255,0.8)'} !important; color: ${c.muted} !important; }
  .leaflet-control-attribution a { color: ${c.primary} !important; }
  .leaflet-bar a { background: ${c.card}; color: ${c.text}; border-bottom-color: ${c.border}; }
  .open-btn { margin-top: 8px; padding: 8px 12px; border: 0; border-radius: 8px; background: ${PIN_COLOR}; color: #ffffff; font-weight: 600; font-size: 13px; }
  .sub { font-size: 12px; opacity: 0.75; margin-top: 2px; }
</style>
</head>
<body>
<div id="map"></div>
<script>
  var MODE = ${safeJson(mode)};
  var PRIMARY = ${safeJson(PIN_COLOR)};

  function post(payload) {
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(payload));
  }

  var map = L.map('map', { zoomControl: false, attributionControl: false })
    .setView([${DEFAULT_CENTER.latitude}, ${DEFAULT_CENTER.longitude}], 7);
  L.control.zoom({ position: 'topleft' }).addTo(map);
  L.control.attribution({ position: 'bottomleft', prefix: false }).addTo(map);

  L.tileLayer(${safeJson(tiles)}, {
    maxZoom: 19,
    referrerPolicy: 'origin',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).addTo(map);

  var icon = L.divIcon({
    className: '',
    html: '<svg width="30" height="40" viewBox="0 0 30 40" xmlns="http://www.w3.org/2000/svg">' +
          '<path d="M15 1C7.3 1 1 7.3 1 15c0 10.5 14 24 14 24s14-13.5 14-24C29 7.3 22.7 1 15 1z" fill="' + PRIMARY + '" stroke="#ffffff" stroke-width="2"/>' +
          '<circle cx="15" cy="15" r="5.5" fill="#ffffff"/></svg>',
    iconSize: [30, 40],
    iconAnchor: [15, 40],
    popupAnchor: [0, -36]
  });

  // ---- view mode: many markers ----
  var layer = L.layerGroup().addTo(map);

  window.setMarkers = function (list) {
    layer.clearLayers();
    list.forEach(function (m) {
      var marker = L.marker([m.latitude, m.longitude], { icon: icon }).addTo(layer);
      var box = document.createElement('div');
      var title = document.createElement('b');
      title.textContent = m.title;
      box.appendChild(title);
      if (m.subtitle) {
        var sub = document.createElement('div');
        sub.className = 'sub';
        sub.textContent = m.subtitle;
        box.appendChild(sub);
      }
      var btn = document.createElement('button');
      btn.className = 'open-btn';
      btn.textContent = 'View Memory';
      btn.onclick = function () { post({ type: 'OPEN', id: m.id }); };
      box.appendChild(btn);
      marker.bindPopup(box);
    });
  };

  window.fitAll = function () {
    var pts = [];
    layer.eachLayer(function (l) { pts.push(l.getLatLng()); });
    if (pts.length === 1) map.setView(pts[0], 14, { animate: true });
    else if (pts.length > 1) map.fitBounds(L.latLngBounds(pts), { padding: [60, 60], animate: true });
  };

  // ---- pick mode: a single draggable-by-tap pin ----
  var pin = null;

  window.setPin = function (lat, lng, zoom) {
    if (pin) pin.setLatLng([lat, lng]);
    else pin = L.marker([lat, lng], { icon: icon }).addTo(map);
    map.setView([lat, lng], zoom || map.getZoom(), { animate: true });
  };

  window.clearPin = function () {
    if (pin) { map.removeLayer(pin); pin = null; }
  };

  if (MODE === 'pick') {
    map.on('click', function (e) {
      if (pin) pin.setLatLng(e.latlng);
      else pin = L.marker(e.latlng, { icon: icon }).addTo(map);
      post({ type: 'PICK', latitude: e.latlng.lat, longitude: e.latlng.lng });
    });
  }

  post({ type: 'READY' });
</script>
</body>
</html>`;
}

const LeafletMap = forwardRef<LeafletMapHandle, Props>(function LeafletMap(
  { mode, markers = [], initialPin = null, onPick, onOpenMarker, style },
  ref,
) {
  const { colors, isDark } = useTheme();
  // react-native-webview's typings default its generic to `undefined`, which collapses the props to `never`.
  // Passing `object` explicitly fixes the TypeScript error.
  const webRef = useRef<WebView<object>>(null);
  const readyRef = useRef(false);
  const pinRef = useRef<Coords | null>(initialPin);
  const markersRef = useRef<MapMarker[]>(markers);
  const handlers = useRef({ onPick, onOpenMarker });
  handlers.current = { onPick, onOpenMarker };
  markersRef.current = markers;

  // The page is rebuilt only when the theme changes; data is sent in afterwards.
  const html = useMemo(() => buildHtml(mode, isDark, colors), [mode, isDark, colors]);

  const run = useCallback((js: string) => {
    if (readyRef.current) webRef.current?.injectJavaScript(`${js} true;`);
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      setPin: (c, zoom = 14) => {
        pinRef.current = c;
        run(`window.setPin(${c.latitude}, ${c.longitude}, ${zoom});`);
      },
      clearPin: () => {
        pinRef.current = null;
        run('window.clearPin();');
      },
      fitAll: () => run('window.fitAll();'),
    }),
    [run],
  );

  // Keep markers in sync when entries change (new / edited / deleted memories).
  useEffect(() => {
    if (mode === 'view') run(`window.setMarkers(${safeJson(markers)});`);
  }, [markers, mode, run]);

  const onMessage = useCallback(
    (event: WebViewMessageEvent) => {
      let data: { type?: string; id?: string; latitude?: number; longitude?: number };
      try {
        data = JSON.parse(event.nativeEvent.data);
      } catch {
        return;
      }

      if (data.type === 'READY') {
        readyRef.current = true;
        if (mode === 'view') {
          run(`window.setMarkers(${safeJson(markersRef.current)}); window.fitAll();`);
        } else if (pinRef.current) {
          run(`window.setPin(${pinRef.current.latitude}, ${pinRef.current.longitude}, 14);`);
        }
      } else if (data.type === 'PICK' && typeof data.latitude === 'number' && typeof data.longitude === 'number') {
        pinRef.current = { latitude: data.latitude, longitude: data.longitude };
        handlers.current.onPick?.(pinRef.current);
      } else if (data.type === 'OPEN' && typeof data.id === 'string') {
        handlers.current.onOpenMarker?.(data.id);
      }
    },
    [mode, run],
  );

  return (
    <WebView<object>
      ref={webRef}
      // a reload (theme change) means the page must announce READY again
      onLoadStart={() => {
        readyRef.current = false;
      }}
      originWhitelist={['*']}
      source={{ html, baseUrl: 'https://localhost/' }}
      onMessage={onMessage}
      javaScriptEnabled
      domStorageEnabled
      bounces={false}
      overScrollMode="never"
      style={[{ flex: 1, backgroundColor: colors.bg }, style]}
    />
  );
});

export default LeafletMap;
