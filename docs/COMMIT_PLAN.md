# Commit plan


```bash
git init
git add .gitignore package.json package-lock.json tsconfig.json index.ts App.tsx app.json assets
git commit -m "chore: initialise Expo TypeScript project"

git add src/theme.ts src/types src/utils
git commit -m "feat: add theme, entry types and formatting helpers"

git add src/config .env.example
git commit -m "feat: configure Firebase auth with AsyncStorage persistence"

git add src/context/AuthContext.tsx src/screens/LoginScreen.tsx src/screens/RegisterScreen.tsx src/components/Button.tsx src/components/Input.tsx src/components/Loading.tsx
git commit -m "feat: add authentication context and login/register screens"

git add src/navigation firestore.rules
git commit -m "feat: add auth-aware stack and tab navigation, firestore rules"

git add src/services/entriesService.ts src/context/EntriesContext.tsx
git commit -m "feat: add Firestore CRUD service and entries context"

git add src/screens/HomeScreen.tsx src/components/EntryCard.tsx src/components/EmptyState.tsx
git commit -m "feat: journal list with search, favourites filter and memoised cards"

git add src/screens/EntryFormScreen.tsx src/screens/EntryDetailScreen.tsx
git commit -m "feat: create, edit and delete entries"

git add src/services/imageService.ts src/services/locationService.ts
git commit -m "feat: camera/gallery photos and current-location pinning"

git add src/screens/MapScreen.tsx
git commit -m "feat: map screen with entry markers"

git add src/services/notificationService.ts src/screens/ProfileScreen.tsx
git commit -m "feat: profile stats and daily reminder notification"

git add eas.json
git commit -m "build: add EAS profile for Android APK"

git add README.md docs
git commit -m "docs: add README, viva notes and commit plan"

git branch -M main
git remote add origin <your-repo-url>
git push -u origin main
```
