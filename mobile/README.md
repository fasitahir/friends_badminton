# Shuttle Stats for Android

Expo (React Native) app on the same Supabase database as the website. It reads with the publishable key; the database allows only reads with it, so results are still entered on the website.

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
