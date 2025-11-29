---

# Drippit – Build & Deployment Guide

This guide explains how to build, run, and publish **Drippit** in different environments: development, local release, and production (Play Store).
It also covers **Expo EAS builds** and **OTA updates with expo-updates**.

---

## 🚀 Development Builds

### Start Metro bundler (Expo)

```sh
expo start
```

* Runs the app inside **Expo Go** (only works with JS-only dependencies).

### Run with Custom Dev Client (for native modules like `react-native-svg`)

```sh
expo start --dev-client
```

* Requires a dev client installed via `expo run:android` or `expo run:ios`.

### Run directly on Emulator/Device (Debug build)

```sh
expo run:android
expo run:ios
```

* Builds and installs a **debug APK/IPA** using native projects (`android/` and `ios/`).

---

## 🛠 Local Release Builds (Gradle)

> Useful for testing production builds locally and preparing uploads to the Play Store.

### 1. Clean project

```sh
cd android
./gradlew clean
```

### 2. Build Release APK

```sh
./gradlew assembleDebug
```

* Output:

  ```
  android/app/build/outputs/apk/release/app-release.apk
  ```


### 3. Build Release APK

```sh
./gradlew assembleRelease
```

```sh
keytool -genkey -v -keystore upload-release.keystore -keyalg RSA -keysize 2048 -validity 10000 -alias release
```

* Output:

  ```
  android/app/build/outputs/apk/release/app-release.apk
  ```

### 4. Build Release AAB (Play Store format)

```sh
./gradlew bundleRelease
```

* Output:

  ```
  android/app/build/outputs/bundle/release/app-release.aab
  ```

### 5. Install on Emulator/Device

```sh
adb install -r app/build/outputs/apk/release/app-release.apk
```

---

## ☁️ Expo EAS Builds (Recommended for Production)

Expo EAS makes Play Store builds easier by handling signing and cloud compilation.

### 1. Install & Configure EAS

```sh
npm install -g eas-cli
eas login
eas build:configure
```

### 2. Build for Play Store

```sh
eas build -p android --profile production
```

* Output: `.aab` file ready for Play Store.

*(Expo can manage signing keys automatically or let you provide your own.)*

---

## 📦 Play Store Upload

1. Go to [Google Play Console](https://play.google.com/console).
2. Create a new app → Internal testing track (first time).
3. Upload the `.aab` file (`app-release.aab`).
4. Add testers (Google accounts).
5. Wait for processing → Install from Play Store.

---

## 🔄 OTA Updates with expo-updates

`expo-updates` allows you to push **JS and asset updates instantly** without requiring a new Play Store upload.

### 1. Install

```sh
expo install expo-updates
```

### 2. Configure

* After prebuild (`expo prebuild`), `expo-updates` will be added to native code.
* Make sure your `app.json` has:

  ```json
  {
    "expo": {
      "updates": {
        "url": "https://u.expo.dev/YOUR-PROJECT-ID",
        "enabled": true,
        "fallbackToCacheTimeout": 0
      }
    }
  }
  ```

### 3. Publish an Update

```sh
eas update --branch production --message "Fix SVG rendering issue"
```

* This immediately ships updates (JS, assets) to users who already installed your app.

### 4. Typical Workflow

* Big changes (native modules, permissions) → new **Play Store build** (`eas build`).
* Small fixes (JS, assets, UI tweaks) → **EAS update** (`eas update`).

---

## 🐞 Debugging Release Issues

* Check logs:

  ```sh
  adb logcat *:E
  ```
* Common fixes for `react-native-svg`:

  * Add to `android/app/proguard-rules.pro`:

    ```
    -keep class com.horcrux.svg.** { *; }
    -keepclassmembers class com.horcrux.svg.** { *; }
    ```
  * Try disabling Hermes in `android/app/build.gradle` if needed.

---

## ✅ Summary

* **Debug builds** → `expo run:android` / `expo run:ios`
* **Local release builds** → `./gradlew assembleRelease` / `./gradlew bundleRelease`
* **Play Store builds** → `eas build -p android --profile production`
* **OTA updates** → `eas update --branch production`

---