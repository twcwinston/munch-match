# Munch Match 🍽️

A Tinder-style meal voting app for couples. Swipe on meals together and find dishes you both love!

## Features

- 👆 **Swipe to Vote** - Like Tinder, but for dinner
- 💑 **Couple Matching** - When both partners swipe right, it's a match!
- 🥗 **Dietary Filters** - Supports vegetarian, vegan, gluten-free, and more
- 🏠 **Household System** - Create or join a household with your partner
- 📱 **Cross-Platform** - Works on iOS, Android, and web

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn
- Expo CLI (`npm install -g expo-cli`)
- iOS Simulator (Mac) or Android Emulator, or Expo Go app on your device

### Installation

1. **Install dependencies:**
   ```bash
   cd app
   npm install
   ```

2. **Configure Supabase:**
   
   Edit `src/lib/supabase.ts` and replace the placeholder values:
   ```typescript
   const SUPABASE_URL = 'https://your-project-id.supabase.co';
   const SUPABASE_ANON_KEY = 'your-anon-key-here';
   ```

3. **Start the development server:**
   ```bash
   npx expo start
   ```

4. **Run on your device:**
   - Press `i` for iOS Simulator
   - Press `a` for Android Emulator
   - Press `w` for web browser
   - Scan the QR code with Expo Go app on your phone

## Project Structure

```
app/
├── src/
│   ├── app/                    # Expo Router pages
│   │   ├── _layout.tsx         # Root layout with auth provider
│   │   ├── index.tsx           # Entry point / splash redirect
│   │   ├── (auth)/             # Authentication screens
│   │   │   ├── welcome.tsx     # Onboarding carousel
│   │   │   ├── signup.tsx      # Email/password signup
│   │   │   ├── login.tsx       # Login
│   │   │   └── onboarding.tsx  # Profile & household setup
│   │   └── (main)/             # Main app screens
│   │       ├── home.tsx        # Dashboard
│   │       ├── swipe.tsx       # Swiping interface
│   │       ├── match.tsx       # Match celebration
│   │       ├── no-match.tsx    # No match screen
│   │       └── settings.tsx    # App settings
│   ├── components/             # Reusable UI components
│   │   ├── Button.tsx          # Themed button
│   │   ├── Header.tsx          # App header
│   │   ├── SwipeCard.tsx       # Meal swipe card
│   │   ├── CardStack.tsx       # Card deck
│   │   └── OnboardingSlide.tsx # Carousel slide
│   ├── lib/                    # Core utilities
│   │   ├── supabase.ts         # Supabase client
│   │   ├── auth.tsx            # Auth context
│   │   └── constants.ts        # Theme colors, spacing
│   ├── hooks/                  # Custom React hooks
│   │   ├── useSession.ts       # Voting session logic
│   │   └── useHousehold.ts     # Household management
│   └── types/                  # TypeScript definitions
│       └── index.ts            # DB schema types
├── assets/                     # Images, fonts
├── app.json                    # Expo config
├── package.json
└── tsconfig.json
```

## Tech Stack

- **Framework:** React Native + Expo SDK 54
- **Navigation:** Expo Router v6
- **Backend:** Supabase (Auth, Database, Realtime)
- **Animations:** React Native Reanimated
- **Gestures:** React Native Gesture Handler
- **Auth Storage:** Expo Secure Store
- **Language:** TypeScript

## TODO

This is a scaffold with placeholder implementations. Key features to implement:

- [ ] Full gesture-based card swiping with animations
- [ ] Real-time sync between partners using Supabase Realtime
- [ ] Match detection algorithm
- [ ] Meal deck loading from database
- [ ] Session history and statistics
- [ ] Push notifications for partner activity
- [ ] Recipe view and meal details
- [ ] Subscription/premium features
- [ ] Profile photo uploads

## Color Palette

| Color | Hex | Usage |
|-------|-----|-------|
| Primary | `#FF6B6B` | Coral red - main brand color |
| Secondary | `#4ECDC4` | Teal - accents, likes |
| Accent | `#FFE66D` | Yellow/gold - super likes |
| Success | `#00B894` | Green - confirmations |
| Danger | `#FF7675` | Light red - warnings |

## Scripts

```bash
npm start          # Start Expo dev server
npm run android    # Run on Android
npm run ios        # Run on iOS  
npm run web        # Run in browser
npm run typecheck  # TypeScript check
```

## License

Private - All rights reserved
