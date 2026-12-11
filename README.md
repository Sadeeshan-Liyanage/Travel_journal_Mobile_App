# Travel Journal

A cross-platform mobile app (React Native + Expo + TypeScript) for capturing travel memories: write an entry, attach a photo, pin the place, and see all your memories on a map.

**Module:** ITS 2127 Advanced Mobile Developer – Final Examination Assignment (IJSE Graduate Diploma in Software Engineering)

## Features

| Area | What it does |
|---|---|
| Authentication | Register, log in, log out, forgot-password email (Firebase Auth). Session persists after restart. |
| CRUD | Create, read, update and delete journal entries (Cloud Firestore, real-time sync). |
| State management | React Context (`AuthContext`, `EntriesContext`) with loading/error states, memoised values and `React.memo` list items. |
| Navigation | Stack (auth flow, detail, form modal) + Bottom Tabs (Journal, Map, Profile). |
| Camera & gallery | Take a photo or pick one; images are resized/compressed before saving. |
| Geolocation | Pin your current location with reverse-geocoded address; open it in Google Maps. |
| Map | All pinned memories shown as markers; tap a marker callout to open the entry. |
| Push/local notifications | Optional daily reminder at 8 PM to write an entry. |
| Extras | Search, favourites filter, profile stats, pull-free real-time updates. |

## Tech stack

Expo SDK 58 · React Native 0.88 · TypeScript · React Navigation 7 · Firebase Auth + Firestore · expo-image-picker · expo-image-manipulator · expo-location · expo-notifications · react-native-maps

## Project structure

```
App.tsx                      Providers + navigation container
src/
  config/firebase.ts         Firebase init (auth persistence via AsyncStorage)
  context/                   AuthContext, EntriesContext (global state)
  navigation/                RootNavigator (auth/main switch, stack, tabs) + route types
  screens/                   Login, Register, Home, EntryForm, EntryDetail, Map, Profile
  components/                Button, Input, EntryCard, EmptyState, Loading
  services/                  Firestore CRUD, image, location, notifications
  types/ utils/ theme.ts
firestore.rules              Security rules (users can only access their own data)
```

## Setup

### 1. Prerequisites
- Node.js 20+ and npm
- A phone with the **Expo Go** app (or an Android emulator)
- A free Google account for Firebase

### 2. Firebase project
1. Go to <https://console.firebase.google.com> → **Add project**.
2. **Build → Authentication → Get started → Email/Password → Enable.**
3. **Build → Firestore Database → Create database** (production mode, any region).
4. Open the **Rules** tab, paste the contents of `firestore.rules`, and **Publish**.
5. **Project settings → Your apps → Web (`</>`)** → register an app → copy the `firebaseConfig` values.

### 3. Install & configure
```bash
git clone <your-repo-url>
cd travel-journal
npm install
cp .env.example .env    
```

### 4. Run
```bash
npx expo start
```
Scan the QR code with Expo Go (Android) or the Camera app (iOS).

> Map tab: Expo Go already includes Google Maps on Android. For a standalone APK, add your own key in `app.json` → `expo.android.config.googleMaps.apiKey` (Google Cloud Console → enable **Maps SDK for Android** → create an API key).

## Build the Android APK

```bash
npm install -g eas-cli
eas login
# open eas.json and paste your Firebase values into build.preview.env
eas build --platform android --profile preview
```
EAS prints a download link for the `.apk` when the build finishes (about 10–15 minutes). Install it on an Android phone and test it.

**APK download:** _paste your link here_

## Data model

`users/{uid}/entries/{entryId}`

```
title: string        description: string
photoUri: string | null   (compressed base64 data URI)
place: { latitude, longitude, address } | null
favorite: boolean    createdAt: number    updatedAt: number
```


