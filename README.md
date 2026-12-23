# CalPalX

A simple, mobile-first calorie tracker built with **React Native (Expo + TypeScript)** that tracks meal calories from **one photo** while keeping token usage tiny and working on **free vision LLMs**.

## How CalPalX Achieves High Accuracy Without Burning Tokens

1. **Client-Side Image Compression (`512px`, JPEG 0.72)** — shrinks meal photos by ~75% before upload so vision token usage stays around **~300–400 tokens/scan**.
2. **Ultra-Compact Vision Prompt (~88 tokens)** — the free vision model (**Google Gemini Free Tier**, **Groq Vision Free**, or **OpenRouter `:free`**) does *not* guess calorie math. It only identifies each food component, estimates edible grams using plate/utensil cues, and flags **hidden calories** (cooking oil, butter, dressings, sauces).
3. **Deterministic Grounding in Public Nutrition Data (0 LLM Tokens)** — every detected food is matched against:
   - **Bundled USDA SR Legacy / Foundation Foods** (instant, offline, 0 network calls)
   - **USDA FoodData Central API** (free `DEMO_KEY` out of the box)
   - **Open Food Facts API** (free public database + **0-token Barcode lookup**)
   - **On-device persistent cache** so repeat foods never trigger extra lookups
4. **1-Tap Portion Refinement** — quick `− / +` gram steppers and `0.5× / 1.5×` chips let you nudge any item to dial in ~95% real-world accuracy.

## Features

- **Simple Username + 4-Digit PIN Accounts & 5-Upload Limit**:
  - Instant username (or email) + 4-digit PIN sign-in with 1-step **Reset PIN** and a 1-tap **Logout** button — zero email server required.
  - Each standard user account gets **5 AI photo uploads** (plus unlimited 0-token USDA & barcode logging) to protect your free-tier LLM quota.
- **Admin Mode**:
  - Signing in as `varunm0594@gmail.com` (or `varunm0594`) unlocks an **Admin** tab with AI token usage, per-model scan counts, USDA grounding rate, active users, per-user quota controls (`Reset` / `+5 Scans`), and recent scan audit logs.
- **Today Dashboard**: Calorie progress ring, macros (Protein / Carbs / Fat), daily history switcher, and logged meal breakdown with USDA grounding & token badges.
- **1-Photo Snap + 0-Token Search & Barcode**: Snap or upload a single photo, search USDA/Open Food Facts directly with 0 tokens, or look up packaged foods by barcode.
- **BMR, Deficit & Time to Goal Weight**:
  - **Mifflin-St Jeor BMR** and **TDEE** comparison (flags if daily target dips below BMR).
  - Tracks **Today's Deficit** and **7-Day Rolling Average Deficit**.
  - Projects **weeks, days, and estimated date to Goal Weight** (using `7,700 kcal/kg` / `3,500 kcal/lb`), plus quick weight check-ins.
  - Supports **Imperial (`lb / ft-in`)** and **Metric (`kg / cm`)**.

## Live Free Web App

CalPalX auto-deploys to **GitHub Pages** on every push to `main`:
- **Live URL:** https://walterwhitevii.github.io/CalPalX/

## Quick Start

```bash
npm install
npm start                # Scan QR code with Expo Go on iOS or Android
npm run web              # Preview in browser
npm run build:android:apk  # Build installable Android .apk via Expo EAS Cloud
npm run build:android:play # Build signed Google Play Store .aab
npm test                 # Run unit tests (BMR, deficit, USDA grounding, vision parser)
npm run typecheck
```

See [ANDROID_RELEASE.md](./ANDROID_RELEASE.md) for the 5-minute Android APK install & Play Store submission guide, and [PRIVACY_POLICY.md](./PRIVACY_POLICY.md) for the Play Console privacy policy.

## Using a Free Vision Model (Optional — Works Immediately in Demo & 0-Token Search Mode)

Open the **BMR & Goal** tab inside CalPalX and paste a free API key from any supported provider (saved locally on your device only):

- **Google Gemini Free Tier** (Recommended): `gemini-3.5-flash-lite` — get a free key at [aistudio.google.com/apikey](https://aistudio.google.com/apikey)
- **Groq Vision Free Tier**: `meta-llama/llama-4-scout-17b-16e-instruct` — get a free key at [console.groq.com/keys](https://console.groq.com/keys)
- **OpenRouter Free Models**: `google/gemini-2.0-flash-exp:free` — get a free key at [openrouter.ai/keys](https://openrouter.ai/keys)
