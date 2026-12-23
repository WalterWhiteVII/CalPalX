# CalPalX — Android Production Build & Install Guide

CalPalX is configured with **Expo EAS Build** (`eas.json` + `app.json`) so you can build an installable **Android `.apk`** right from Windows (no Android Studio required) or a signed **`.aab`** for the Google Play Store.

---

## Option 1: Install CalPalX on Your Android Phone Today (Standalone `.apk` — 5 Minutes)

### 1. One-time EAS CLI login (free Expo account)
```powershell
cd C:\Users\varun\.gemini\antigravity\scratch\CalPalX
npx.cmd eas-cli login
npx.cmd eas-cli init
```

### 2. Add your Gemini API key securely to Expo Cloud Builds (keeps it out of GitHub!)
```powershell
npx.cmd eas-cli env:create --name EXPO_PUBLIC_GEMINI_API_KEY --value "YOUR_GEMINI_KEY" --environment preview --visibility sensitive
npx.cmd eas-cli env:create --name EXPO_PUBLIC_GEMINI_API_KEY --value "YOUR_GEMINI_KEY" --environment production --visibility sensitive
```
*(You can also paste or change your free Gemini/Groq key anytime directly inside the app's **Goal** tab.)*

### 3. Build your release `.apk`
```powershell
npm.cmd run build:android:apk
```
When the cloud build finishes (~5–8 minutes):
1. EAS prints a **QR code and direct `.apk` download link**.
2. Open the link on your Android phone, tap **Download**, and tap **Install** (allow "Install unknown apps" for Chrome if prompted).
3. Launch **CalPalX** — sign in as `varunm0594` (or `varunm0594@gmail.com`) + any 4-digit PIN for unlimited AI photo scans + Admin Console!

---

## Option 2: Publish to Google Play Store (Signed `.aab`)

1. Create a **Google Play Console** account (**$25 one-time fee**).
2. Build the signed Play Store bundle (`.aab`):
   ```powershell
   npm.cmd run build:android:play
   ```
3. Upload to Google Play Console (`Internal testing` → `Closed testing` → `Production`), or automate uploads with:
   ```powershell
   npx.cmd eas-cli submit --platform android --profile production
   ```
4. Use this ready-made Privacy Policy URL in Play Console:
   `https://github.com/WalterWhiteVII/CalPalX/blob/main/PRIVACY_POLICY.md`
5. In Play Console **App Content → Data Safety**:
   - Photos are sent transiently to your configured AI provider for calorie analysis (not shared with data brokers).
   - Camera permission is used only for meal photos & barcode scanning (`RECORD_AUDIO` is explicitly blocked in `app.json`).
