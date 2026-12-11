# Viva notes (40% of the marks, so read this twice)

Walk through the app in this order and you'll cover everything the examiner wants: **idea → architecture → auth → state → CRUD → navigation → native APIs → build.**

## 30-second pitch
"Travel Journal lets a user log trips as entries with a photo and a pinned location. They're stored per-user in Firestore, synced in real time, and shown as a list and on a map. I used React Context for global state, Firebase Auth for login, and Stack + Tab navigation. The camera, location and notification APIs are the extra features."

## Architecture in one picture
```
UI (screens/components)
   │ useAuth()/useEntries()
Context (global state: user, entries, loading, error)
   │ calls
Services (Firestore CRUD, image, location, notifications)
   │
Firebase (Auth + Firestore)
```
Screens never talk to Firebase directly. They call context functions, and the context calls services. That separation is why the code is easy to test and change.

## Questions you will probably get

**Why Context and not Redux?** The state is small (current user + one list of entries). Context is built into React, has no boilerplate, and is enough here. I split it into two providers (auth, entries) so a change in one doesn't re-render consumers of the other, and I memoised the values with `useMemo`/`useCallback`. Redux would make sense if the state were large or needed middleware/devtools.

**How does authentication work?** `createUserWithEmailAndPassword` / `signInWithEmailAndPassword`. `onAuthStateChanged` in `AuthContext` updates `user`. `RootNavigator` renders the Auth stack when `user` is null and the Main stack otherwise, so logged-out users can't reach app screens. Persistence uses AsyncStorage (`getReactNativePersistence`), so the session survives app restarts. Firebase issues and refreshes the JWT token for us.

**Where is CRUD?** `services/entriesService.ts`: `addDoc` (Create), `onSnapshot` (Read), `updateDoc` (Update), `deleteDoc` (Delete). `EntriesContext` wraps them.

**Why `onSnapshot` instead of fetching once?** Real-time listener: any add/edit/delete updates the UI automatically, so no manual refresh or refetch logic. The listener is unsubscribed in the `useEffect` cleanup and restarted when the user changes.

**How do you handle loading and errors?** Context exposes `loading` and `error`. Home shows a spinner, an error state, or an empty state. Buttons show a spinner while saving. Auth errors are mapped from Firebase codes to friendly messages.

**How did you avoid unnecessary re-renders?** `React.memo` on `EntryCard`, stable callbacks via `useCallback`, `useMemo` for filtered lists and context values, and `FlatList` virtualisation (`initialNumToRender`, `windowSize`, `removeClippedSubviews`).

**Why is the photo stored as base64 in Firestore?** Firebase Storage now requires a paid plan. I resize to 800px and compress to 50% JPEG (about 100 KB) so it fits comfortably under Firestore's 1 MB document limit. Trade-off: not ideal at scale. In production I'd use Storage (or Cloudinary/S3) and save only the URL.

**How is user data secured?** Firestore rules (`firestore.rules`) only allow `request.auth.uid == uid` on `users/{uid}/entries/*`. Each user's entries live in their own sub-collection, so no user can read another's data. Firebase config keys are not secrets, since the rules are what protect the data.

**Why a sub-collection (`users/{uid}/entries`)?** Simple security rules and `orderBy('createdAt')` works without a composite index.

**Which native APIs did you use and how do permissions work?** Camera/gallery (`expo-image-picker`), location + reverse geocoding (`expo-location`), local scheduled notifications (`expo-notifications`). Each one asks for permission at the moment of use, and if denied, the user sees a clear message. Permission strings are declared in `app.json`.

**Local vs push notifications?** I used a *local* daily-scheduled notification (no server needed). Remote push would need a backend or FCM and a dev build.

**Navigation structure?** Auth stack (Login, Register) when logged out. When logged in: a root native stack (Tabs, EntryDetail, EntryForm as modal) with Bottom Tabs (Journal, Map, Profile) inside. Route params are typed in `navigation/types.ts`.

**What would you improve with more time?** Move photos to cloud storage, offline-first sync, image gallery per entry, date filters, unit tests, dark mode.

## Be ready to demo
1. Register → land on empty Journal.
2. Add an entry with photo + location → appears instantly.
3. Open it → Edit → change title → Delete (with confirm).
4. Map tab → marker → callout → opens entry.
5. Profile → toggle reminder → logout → login again (data is still there).

## Code you should be able to open and explain line by line
`AuthContext.tsx`, `EntriesContext.tsx`, `entriesService.ts`, `RootNavigator.tsx`, `EntryFormScreen.tsx`.
