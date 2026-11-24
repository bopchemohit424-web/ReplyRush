# ReplyRush

ReplyRush is an Android communication-practice app built with React Native, Expo, and TypeScript. It gives users short, realistic situations to practice responding clearly and confidently, then offers transparent feedback based on local wording rules.

## Purpose

The app is designed for low-pressure practice with everyday communication. Users can try their own replies, reflect on how clearly and respectfully they communicate, and build a regular practice habit.

## Implemented features

- **Five practice scenarios:** Quick Reply, handling teasing, speaking up confidently, everyday conversation, and thinking under pressure.
- **Write and review replies:** Enter a response in your own words and see feedback on clarity, relevance, confidence and directness, respectful tone, and answer length.
- **Rule-based feedback:** Feedback is generated locally from answer length and scenario-specific wording cues. It is not AI-generated, does not use a remote AI service, and is not an AI score. Example replies are offered as optional learning suggestions.
- **XP and completion tracking:** A first completion awards the challenge’s XP. Repeating a completed challenge does not award XP again.
- **Practice streaks:** The app tracks practice by local calendar date. Multiple challenges on one day count as one streak day; consecutive days extend the streak, and a missed day starts a new streak on the next practice day. The longest streak is retained.
- **Saved progress:** XP, completed challenge IDs, streak data, longest streak, and dated practice history are stored on-device with AsyncStorage and loaded before the app displays progress.
- **Progress dashboard:** Shows XP, level progress, streaks, completed challenges, and weekly practice activity from saved progress.
- **Profile:** Edit and save a display name locally, with XP, streak, and completion totals from the shared progress state.
- **Expo Router navigation:** Home, Practice, Progress, and Profile tabs, with a dedicated challenge screen.

Progress and the display name are stored locally on the device; there is no account sync or cloud backup implemented.

## Technologies

- React Native 0.88
- Expo SDK 58
- TypeScript
- Expo Router
- AsyncStorage for on-device persistence
- Expo Linear Gradient and Expo Vector Icons

## Getting started

Install Node.js and npm, then from the project directory run:

```sh
npm install
npm run start
```

Scan the Expo QR code with Expo Go on an Android device. To start the app on an Android emulator, use:

```sh
npm run android
```

To check TypeScript types:

```sh
npm run typecheck
```

## Current project status

The core practice flow and the Home, Practice, Progress, and Profile screens are implemented. Practice feedback, XP protection, streak calculations, history, and profile-name storage are local features. Onboarding, English lessons, interview practice, AI-generated feedback, user accounts, and cloud synchronization are not currently implemented.

An EAS preview profile is configured to produce an internal Android APK, but this README does not provide a download link or indicate that a build artifact is available.
