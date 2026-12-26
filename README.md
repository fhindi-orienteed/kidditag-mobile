# KiddiTag Mobile

Official **KiddiTag** caregiver mobile application built with **Expo SDK 58**, **React Native 0.88**, and **Expo Router**. Manage children profiles, smart QR/NFC safety tags, emergency contacts, real-time scan notifications, and account security from iOS and Android.

---

## Features

- **Authentication & Security**
  - Email/password sign-in, registration, forgot-password recovery, and **2FA (6-digit OTP)** verification
  - **Google Sign-In** (`expo-auth-session`) for iOS, Android, and Web
  - Native password manager autofill (`www.kidditag.app` associated domains / Digital Asset Links)
  - **App Lock**: Biometric authentication (Face ID / Fingerprint via `expo-local-authentication`) and a 4-digit numeric **PIN keypad** with auto-validation on cold launch and app resume
- **Children & Medical Profiles**
  - Borderless full-width list with real-time **search** (name, allergies, medical notes, tag codes) and **filter chips** (*All*, *Has Tags*, *No Tags*, *Allergies*, *Has Contacts*)
  - Dedicated **Child Details** screen with medical & allergy info, linked tags, linked emergency contacts, scan history (with Maps integration), shareable access code, edit, and delete
- **Smart Tags**
  - View, activate/deactivate, claim, link/unlink smart QR & NFC tags to child profiles, and inspect scan activity
- **Emergency Contacts**
  - Manage caregiver and emergency contacts with priorities, phone/WhatsApp/email details, and child assignments
- **Real-Time Push Notifications**
  - Expo Push Notifications (`expo-notifications`) registered automatically with the KiddiTag API (`POST /api/notifications/push-token`)
  - In-app Notifications Center with unread counters, read/unread badges, mark-all-read, and delete
- **Multilingual & Instant RTL**
  - Full support for **5 languages**: English (`en`), Español (`es`), Français (`fr`), العربية (`ar`, RTL), and עברית (`he`, RTL)
  - Instant layout direction switching without requiring a manual reinstall

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | [Expo SDK 58](https://expo.dev) (`expo ~58.1.5`) |
| Runtime | React `19.3.0` / React Native `0.88.2` (New Architecture enabled) |
| Navigation | `expo-router ~58.1.2` (file-based typed routes) |
| Language | TypeScript `6.0.3` |
| HTTP Client | `axios ^1.7.9` |
| Secure Storage | `expo-secure-store` |
| Auth & Biometrics | `expo-auth-session`, `expo-web-browser`, `expo-local-authentication` |
| Notifications | `expo-notifications`, `expo-device` |
| Icons | `@expo/vector-icons` (`Ionicons`) |
| App Identifier | `app.kidditag.mobile` (iOS & Android) |
| URL Scheme | `kidditag://` |

---

## Screens

### Entry & Onboarding
| Route | File | Description |
| --- | --- | --- |
| `/` | `app/index.tsx` | Entry redirector (routes to Onboarding, Login, or Dashboard based on session & onboarding state) |
| `/onboarding` | `app/onboarding.tsx` | 3-slide swipeable onboarding flow (Smart QR & NFC, Instant Alerts, Privacy First) with Skip & Get Started |

### Authentication (`app/(auth)/`)
| Route | File | Description |
| --- | --- | --- |
| `/login` | `app/(auth)/login.tsx` | Sign-in screen with brand logo, language switcher, show/hide password toggle, autofill support, Google Sign-In, and 2FA OTP step |
| `/register` | `app/(auth)/register.tsx` | Account registration screen with email/password validation and Google Sign-Up |
| `/forgot-password` | `app/(auth)/forgot-password.tsx` | Password reset request flow via email |

### Main Dashboard Tabs (`app/(tabs)/`)
| Tab / Route | File | Description |
| --- | --- | --- |
| **Overview** (`/(tabs)`) | `app/(tabs)/index.tsx` | Caregiver hero header, 4 color-coded summary stat cards (Children, Active Tags, Contacts, Unread Alerts), and Recent Activity feed |
| **Children** (`/(tabs)/children`) | `app/(tabs)/children.tsx` | Searchable & filterable list of child profiles with tag/contact/allergy badges and Add Child modal |
| **Smart Tags** (`/(tabs)/tags`) | `app/(tabs)/tags.tsx` | Smart QR/NFC tags list with active status, child assignment, claim/link/toggle actions |
| **Contacts** (`/(tabs)/contacts`) | `app/(tabs)/contacts.tsx` | Full-width emergency contacts list with relationship, priority badges, and Add/Edit/Delete support |
| **Settings** (`/(tabs)/settings`) | `app/(tabs)/settings.tsx` | Grouped settings menu: **General** (Account, Personal Information), **Security** (Change Password, Biometric toggle, PIN toggle), **Application Settings** (Language, Notifications toggle, Dark Mode toggle), **About & Support** (Contact Us, About Us, About App, Terms & Conditions, Privacy Policy), and Sign Out |

### Detail & Utility Screens
| Route | File | Description |
| --- | --- | --- |
| `/children/[id]` | `app/children/[id].tsx` | Full Child Details screen: medical & allergy profile, linked smart tags, linked emergency contacts, scan history with GPS/Maps links, shareable access code, edit modal, and delete |
| `/notifications` | `app/notifications.tsx` | Notifications center with unread badge, mark-as-read / mark-all-read, delete, and pull-to-refresh |

### Settings Sub-Screens (`app/settings/`)
| Route | File | Description |
| --- | --- | --- |
| `/settings/account` | `app/settings/account.tsx` | Account email, role, verification status, and account overview |
| `/settings/profile` | `app/settings/profile.tsx` | Edit caregiver personal information (name, phone, mobile, address) |
| `/settings/change-password` | `app/settings/change-password.tsx` | Update account password with validation |
| `/settings/pin` | `app/settings/pin.tsx` | 2-step numeric keypad to set and confirm a 4-digit App Lock PIN |
| `/settings/language` | `app/settings/language.tsx` | Full-screen language selector (`en`, `es`, `fr`, `ar`, `he`) with selected checkmark and confirmation dialog |
| `/settings/about-app` | `app/settings/about-app.tsx` | App overview, version, build info, and KiddiTag platform description |

### Global Overlays & Shared Components (`src/components/`)
- `AnimatedSplash.tsx` — Branded animated splash screen with shield logo
- `AppLockOverlay.tsx` — Full-screen Biometric & 4-digit PIN keypad lock overlay
- `ScreenHeader.tsx` — Unified purple branded header with optional back button, notification bell, and action icon
- `LanguageSwitcher.tsx` — Compact language switcher modal used on auth screens
- `GoogleSignInButton.tsx` — Platform-aware Google OAuth button
- `UI.tsx` — Shared `Badge`, `EmptyState`, `InputField`, `PrimaryButton`, and `Card` primitives

---

## Project Structure

```text
kidditag-mobile/
├── app/
│   ├── _layout.tsx                  # Root layout, providers, RTL direction, splash & app lock
│   ├── index.tsx                    # Entry route guard
│   ├── onboarding.tsx               # 3-step onboarding carousel
│   ├── notifications.tsx            # Notifications center
│   ├── (auth)/
│   │   ├── _layout.tsx
│   │   ├── login.tsx
│   │   ├── register.tsx
│   │   └── forgot-password.tsx
│   ├── (tabs)/
│   │   ├── _layout.tsx              # Safe-area-aware bottom tab navigator
│   │   ├── index.tsx                # Overview
│   │   ├── children.tsx             # Children list + search & filter bar
│   │   ├── tags.tsx                 # Smart Tags
│   │   ├── contacts.tsx             # Emergency Contacts
│   │   └── settings.tsx             # Grouped Settings menu
│   ├── children/
│   │   └── [id].tsx                 # Child Details
│   └── settings/
│       ├── account.tsx
│       ├── profile.tsx
│       ├── change-password.tsx
│       ├── pin.tsx
│       ├── language.tsx
│       └── about-app.tsx
├── src/
│   ├── components/                  # AnimatedSplash, AppLockOverlay, ScreenHeader, UI, etc.
│   ├── context/
│   │   ├── AuthContext.tsx          # Session, tokens, login/register/Google/2FA, push registration
│   │   └── LanguageContext.tsx      # 5-language translations & RTL state
│   ├── services/
│   │   ├── api.ts                   # Axios instance & response unwrapping
│   │   └── pushNotifications.ts     # Expo Push permission & token registration
│   ├── types/
│   │   └── index.ts                 # Shared TypeScript interfaces
│   └── theme.ts                     # Brand colors, spacing, radii
├── assets/                          # App icon, splash logo, adaptive icon
├── store-assets/                    # Play Store / App Store screenshots
├── app.json                         # Expo configuration
├── eas.json                         # EAS Build profiles (development, preview, production)
├── package.json
└── tsconfig.json
```

---

## Environment Variables

Create a `.env` file in the project root (do not commit `.env` to Git):

```env
EXPO_PUBLIC_API_BASE_URL=https://api.kidditag.app/api
EXPO_PUBLIC_WEB_URL=https://www.kidditag.app
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=<your-web-oauth-client-id>
EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=<your-ios-oauth-client-id>
EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID=<your-android-oauth-client-id>
```

> All `EXPO_PUBLIC_*` variables are also configured per build profile inside `eas.json` for cloud builds.

---

## Getting Started

### Prerequisites
- Node.js `>= 20`
- npm (repo includes `.npmrc` with `legacy-peer-deps=true` for clean installs)
- Expo Go (for quick UI testing) or an EAS development/preview build (required on Android for remote push notifications & Google Sign-In)

### Install Dependencies
```bash
npm install
```

### Run Locally
```bash
# Start Metro bundler
npm start

# Launch on Android / iOS / Web
npm run android
npm run ios
npm run web
```

### Typecheck
```bash
npm run typecheck
```

---

## Building with EAS

EAS project: `@orienteed-ps/kidditag-mobile`

```bash
# Internal testing APK (Android)
npx eas-cli build -p android --profile preview

# Production Android App Bundle (AAB for Google Play)
npx eas-cli build -p android --profile production

# Production iOS build (IPA for App Store / TestFlight)
npx eas-cli build -p ios --profile production
```

---

## Notes

- **Android Expo Go**: Starting with Expo SDK 53+, remote `expo-notifications` are disabled in Android Expo Go. `src/services/pushNotifications.ts` automatically skips remote push registration in Expo Go on Android and enables full remote push notifications in development, preview, and production builds.
- **API Documentation**: The backend API reference is available at `https://api.kidditag.app/doc`.
