# VitalSense Mobile

React Native + Expo app for on-device skin lesion screening with ONNX inference.

Run `make` to see all available commands.

## Prerequisites

- Node.js >= 18
- npm or yarn

### iOS (macOS only)

- Xcode >= 15 (install from the Mac App Store)
- Xcode Command Line Tools: `xcode-select --install`
- CocoaPods: `sudo gem install cocoapods`
- An Apple ID (free accounts work for development)

### Android

- [Android Studio](https://developer.android.com/studio) with:
  - Android SDK (API 34+)
  - Android SDK Build-Tools
  - Android SDK Platform-Tools
- `ANDROID_HOME` environment variable set (Android Studio will prompt you)

## Quick start

```bash
make install        # Install npm dependencies
make prebuild       # Generate native ios/ and android/ directories
make device-ios     # Build and run on connected iPhone
# or
make device-android # Build and run on connected Android phone
```

This app uses native modules (`onnxruntime-react-native`), so it **cannot run in Expo Go** -- it needs a development build via `make prebuild` first.

## Running on a physical device

### iOS

1. **Connect your iPhone** via USB.

2. **Build and run**:
   ```bash
   make device-ios
   ```
   This will list connected devices and let you pick yours.

3. **First time only -- set your signing team** in Xcode:
   - Open Xcode with `make xcode`.
   - Select the `VitalSense` target in the project navigator.
   - Go to **Signing & Capabilities**.
   - Pick your Apple ID under **Team** (add it via Xcode > Settings > Accounts if needed).

4. **Trust the developer certificate** on your iPhone:
   - On the phone go to **Settings > General > VPN & Device Management**.
   - Tap your developer certificate and tap **Trust**.
   - You only need to do this once.

### Android

1. **Enable Developer Options** on your phone:
   - Go to **Settings > About phone**.
   - Tap **Build number** 7 times until you see "You are now a developer".

2. **Enable USB Debugging**:
   - Go to **Settings > Developer options** (or **System > Developer options**).
   - Turn on **USB debugging**.

3. **Connect your phone** via USB. When prompted on the phone, tap **Allow USB debugging**.

4. **Verify the connection**:
   ```bash
   adb devices
   ```
   You should see your device listed. If `adb` is not found, add platform-tools to your PATH:
   ```bash
   export PATH="$ANDROID_HOME/platform-tools:$PATH"
   ```

5. **Build and run**:
   ```bash
   make device-android
   ```

## Development workflow

Once the app is installed on your device, you only need the Metro dev server for subsequent changes:

```bash
make start
```

Open the app on your phone -- it connects to Metro over your local network. Your phone and computer must be on the **same Wi-Fi network**.

If the app can't find Metro:
```bash
make tunnel
```

## Backend connection

The app talks to the backend for elevated-risk analysis. The backend URL is in `src/services/ApiService.ts`. For local development, update `API_BASE_URL` to your machine's local IP:

```typescript
const API_BASE_URL = "http://<YOUR_LOCAL_IP>:3000";
```

Find your IP quickly with:
```bash
make ip
```

Make sure the backend is running (`npm start` from the `backend/` directory) and your phone is on the same network.

## Project structure

```
mobile/
├── Makefile                         # All dev commands (run `make` to see them)
├── App.tsx                          # Root component (SafeAreaProvider + Navigation)
├── app.json                         # Expo config (permissions, plugins, assets)
├── metro.config.js                  # Metro bundler config (.onnx asset support)
├── package.json
├── assets/
│   └── model/
│       └── skin_cancer_model.onnx   # On-device inference model (16MB)
└── src/
    ├── constants.ts                 # Types, risk thresholds, config
    ├── theme.ts                     # Design tokens (colors, spacing, typography)
    ├── navigation/
    │   ├── AppNavigator.tsx         # Stack navigator (Camera -> Result)
    │   └── types.ts                 # Navigation param types
    ├── screens/
    │   ├── CameraScreen.tsx         # Camera capture with lens guide
    │   └── ResultScreen.tsx         # Analysis results display
    └── services/
        ├── InferenceService.ts      # ONNX model loading + inference pipeline
        └── ApiService.ts            # Backend API + local fallback routing
```

## Troubleshooting

**"No bundle URL present" (iOS)**: Metro isn't running or can't be reached. Run `make start` in a separate terminal.

**Camera shows black screen**: Make sure you granted camera permissions. On iOS, go to Settings > VitalSense > Camera. On Android, go to Settings > Apps > VitalSense > Permissions.

**ONNX model fails to load**: Run `make prebuild-clean` to regenerate native projects with the bundled model asset.

**`adb devices` shows "unauthorized"**: Unlock your phone and accept the USB debugging prompt. If it doesn't appear, revoke USB debugging authorizations in Developer options and reconnect.

**Build fails after dependency changes**:
```bash
make prebuild-clean
make device-ios   # or device-android
```
