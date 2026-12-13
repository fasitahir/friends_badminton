# Shuttle Stats for Android

Expo (React Native) app on the same Supabase database as the website. Everyone reads with the publishable key (the database allows only reads with it). Admins sign in under Settings with their website login to record and delete matches and create sessions.

## Admin recording

Writes go through the website, never straight to the database:

- `POST /api/mobile/login` checks the login with `verify_admin_login` and returns a 30-day token (stored in the phone's SecureStore).
- `POST /api/mobile/sessions`, `POST /api/mobile/matches`, `DELETE /api/mobile/matches/:id` require that token. Matches use `record_match_with_elo` / `delete_match_with_elo`, the same functions as the website, so Elo stays consistent.
- Offline: every save goes to an on-phone queue (`src/lib/outbox.ts`) and uploads by itself when the connection returns. Each upload carries a phone-made `client_ref`; migration 016 makes the database store each one once (`record_match_once`), so retries never duplicate. A match identical to one already in the session (another admin entered it) comes back as "possible duplicate" for the admin to keep or discard.
- Team matches: each match picks its own teams, and each set records who played, so pairs can rotate; best of any odd number up to 15.
- The website must be deployed (`EXPO_PUBLIC_API_URL`) with `SUPABASE_SERVICE_ROLE_KEY` and `ADMIN_SESSION_SECRET` set. Removing an admin from the database revokes their app access immediately.

```
mobile/
  brand/render-icons.mjs   the mark; renders every icon and splash PNG (npm run icons)
  src/app/                 screens (Expo Router: every file is a route)
  src/components/          Brand, TabBar, Leaderboard, PlayerRow, ui/*
  src/lib/core/            stats logic copied from the website (keep in step with src/lib)
  src/lib/data.ts          one query loads the league; every screen derives from it
  src/theme/tokens.ts      Day and Night palettes, fonts, spacing
```

## Run on your phone

```powershell
cd mobile
copy .env.example .env.local
npm install
npx expo start
```

Scan the QR code with Expo Go. Press `w` to open it in the browser instead.

## Build an APK (Expo EAS, free tier)

```powershell
npm install -g eas-cli
eas login
eas init            # first time only: links the project to your expo.dev account
eas build -p android --profile preview
```

When the build finishes, expo.dev gives a download link for the APK. `--profile production` makes a Play Store bundle (.aab) instead.

## Brand

- Mark: a red cork with three feather vanes whose tips rise in even steps, joined by the skirt's rim. It reads as a shuttlecock and as a rising trend line.
- Day: warm paper `#F6F3EE`, ink `#16130F`. Night: `#0F0E0D`, ivory `#F2EEE6`. Accent: cork red. Gold is only for Elo.
- Type: Space Grotesk (headings, figures), Geist (text), Geist Mono (labels, scores).
- No gradients, no emoji: every icon is drawn in `src/components/ui/Icon.tsx`.
