# CalPalX Privacy Policy

**Effective Date:** December 23, 2026

CalPalX ("the App") is designed with a local-first, privacy-respecting architecture.

## 1. Data Stored Locally on Your Device
- Your username, hashed 4-digit PIN, BMR/TDEE profile (age, height, weight, goal weight, activity level), daily meal logs, and weight check-ins are stored **locally on your device** using on-device storage (`AsyncStorage`).
- CalPalX does not operate a central tracking database or sell your personal health or nutrition data.

## 2. Camera & Photo Library Access
- **Camera permission (`android.permission.CAMERA`)** is used solely when you choose to take a meal photo or scan a food barcode.
- **Photo Library access** is used solely when you choose to upload an existing meal photo.
- Meal photos are compressed locally on-device (`512px` JPEG) before analysis.

## 3. Third-Party Services Used Only When You Trigger Them
- **AI Vision Provider (Google Gemini / Groq / OpenRouter):** When you run a 1-photo AI scan, the compressed meal image is sent directly from your device to the AI provider configured in the App solely to identify food items and estimate gram weights.
- **Public Nutrition Databases:** Text searches and barcode lookups query the public **USDA FoodData Central API** and **Open Food Facts API** to fetch nutrition facts per 100g.

## 4. Deleting Your Data
Because all account logs and preferences are stored locally on your device, you can delete individual meals inside the App or clear all App data at any time via your Android device Settings → Apps → CalPalX → Clear Storage, or by uninstalling the App.

## 5. Contact
Questions about privacy? Open an issue at https://github.com/WalterWhiteVII/CalPalX or contact `varunm0594@gmail.com`.
