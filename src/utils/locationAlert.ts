import { Alert, Linking, Platform } from 'react-native';
import { LocationError } from '../services/locationService';


export function showLocationAlert(error: unknown) {
  const message = error instanceof Error ? error.message : 'Could not get your location.';
  const code = error instanceof LocationError ? error.code : null;

  if (code === 'blocked' || code === 'permission') {
    Alert.alert('Location permission', message, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Open settings', onPress: () => void Linking.openSettings() },
    ]);
  } else if (code === 'services-off') {
    Alert.alert('Location is off', message, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Turn on',
        onPress: () => {
          if (Platform.OS === 'android') {
            Linking.sendIntent('android.settings.LOCATION_SOURCE_SETTINGS').catch(() => void Linking.openSettings());
          } else {
            void Linking.openSettings();
          }
        },
      },
    ]);
  } else {
    Alert.alert('Location', message);
  }
}
