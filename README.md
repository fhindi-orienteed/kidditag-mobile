# KiddieTag Mobile App (Expo)

Caregiver mobile companion app for **KiddieTag** built with Expo, React Native, TypeScript, and Expo Router.

## Features
- **Authentication**: Sign in (with 2FA OTP verification), register, forgot password, secure JWT storage (`expo-secure-store`).
- **Dashboard Overview**: Live counts of children, smart tags, emergency contacts, unread alerts, and recent activity.
- **Children Management**: View, add, edit, and delete child profiles including allergies and medical instructions.
- **Smart Tags**: View, activate/create tags, pause/resume tags, and share emergency scan links.
- **Emergency Contacts**: View, add, edit, delete contacts, and one-tap call.
- **Profile & Push Notifications**: Update caregiver profile details and register for real-time Expo Push Notifications (`expo-notifications`) when tags are scanned.

## Getting Started

1. **Install dependencies**
   ```bash
   cd kidditag-mobile
   npm install
   ```

2. **Configure API URL**
   Edit `.env` (copied from `.env.example`):
   ```env
   EXPO_PUBLIC_API_BASE_URL=https://api.kidditag.app/api
   EXPO_PUBLIC_WEB_URL=https://www.kidditag.app
   ```
   For local API development on a physical phone, replace with your computer's LAN IP (e.g. `http://192.168.1.50:3000/api`).

3. **Start Expo**
   ```bash
   npm start
   ```
   - Press `i` for iOS Simulator
   - Press `a` for Android Emulator
   - Or scan the QR code with **Expo Go** on your phone.

4. **Database migration for push tokens**
   In `kidditag-api`, push the new `push_devices` table:
   ```bash
   npx prisma db push --schema=prisma/schema.mysql.prisma
   ```
