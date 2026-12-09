# RNSIT Lost and Found

Cross-platform Lost and Found application for RNS Institute of Technology (RNSIT), Bengaluru. Built with Expo (TypeScript), Expo Router, `react-native-web`, and a dual-mode backend supporting Supabase and an automatic offline local store (IndexedDB on web, AsyncStorage on mobile).

## Run on Laptop Browser

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the Expo web server:
   ```bash
   npx expo start --web
   ```
3. Open the local URL shown in the terminal (by default `http://localhost:8081`).

When `.env` is not configured, the app runs automatically on the local persistent store with pre-seeded RNSIT student accounts and sample campus posts. You can create multiple accounts, switch users via Profile -> Log Out, upload photos, post items, test keyword matching on the Bulletin Board, send Fulfill Request pings, and chat across accounts.

Seeded sample accounts in local mode (password for all: `rnsit123`):
- `rahul.cse@rnsit.ac.in` (`u/rahul_cse`)
- `karthik.mech@rnsit.ac.in` (`u/karthik_mech`)
- `ananya.ise@rnsit.ac.in` (`u/ananya_ise`)
- `meera.ece@rnsit.ac.in` (`u/meera_ece`)

## Run on Mobile (Android and iOS)

Run with Expo Go on the same Wi-Fi network:
```bash
npx expo start
```
Scan the QR code with Expo Go (Android) or the Camera app (iOS).

To produce standalone Android APK or iOS builds using EAS Build:
```bash
npx eas build -p android --profile preview
```

## Optional: Connect Supabase

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` in `.env`.
3. Open the Supabase SQL Editor and run [`supabase_schema.sql`](./supabase_schema.sql) to create:
   - `profiles`, `posts`, `fulfillments`, `notifications`, and `messages` tables
   - Unique constraints on usernames and `is_username_available` helper function
   - Row Level Security policies for authenticated campus users
   - Public `item-images` Storage bucket
   - Realtime publication on `notifications` and `messages`
4. Restart the Expo server (`npx expo start --web -c`).

## Verification Commands

- TypeScript check:
  ```bash
  npx tsc --noEmit
  ```
- Production web bundle export:
  ```bash
  npx expo export --platform web
  ```
