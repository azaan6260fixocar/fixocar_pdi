# BayCheck PDI — Production Release Signing, Environment Config & Versioning

## 1. Android Release Signing (`android/key.properties`)

1. Generate an upload keystore outside the repository (or inside a git-ignored directory):
   ```bash
   keytool -genkey -v \
     -keystore upload-keystore.jks \
     -keyalg RSA -keysize 2048 -validity 10000 \
     -alias upload
   ```
2. Copy `android/key.properties.example` to `android/key.properties` and populate your local values:
   ```properties
   storePassword=YOUR_KEYSTORE_PASSWORD
   keyPassword=YOUR_KEY_PASSWORD
   keyAlias=upload
   storeFile=../keystore/upload-keystore.jks
   ```
3. `.gitignore` blocks `android/key.properties`, `*.jks`, `*.keystore`, and local `.env` / `dart_defines*.json` files from ever being committed.
4. `android/app/build.gradle.kts` safely checks for `android/key.properties` and wires `signingConfigs.release` into `buildTypes.release`. In CI (`CI=true`), missing signing properties fail the build immediately rather than falling back to a debug key.

## 2. Environment & Public Client Config (`--dart-define`)

`lib/config/app_config.dart` reads public client values at compile time via `String.fromEnvironment`:

- `ENV_NAME` (`development` | `staging` | `production`)
- `API_BASE_URL`
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY` (public RLS-scoped anon key only — **never** embed `service_role` keys, private tokens, or signing passwords in Flutter client builds)

### Local development using a git-ignored JSON file

1. Copy `dart_defines.example.json` to `dart_defines.local.json` (git-ignored).
2. Run or build with:
   ```bash
   flutter run --dart-define-from-file=dart_defines.local.json
   ```
   Or pass flags explicitly:
   ```bash
   flutter build appbundle --release \
     --dart-define=ENV_NAME=production \
     --dart-define=API_BASE_URL=https://api.example.com \
     --dart-define=SUPABASE_URL=https://your-project.supabase.co \
     --dart-define=SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_KEY
   ```

### GitHub Actions Secrets & Variables

In `.github/workflows/flutter-release.yml`:
- Store private signing credentials in **Repository Secrets**: `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`.
- Store public client endpoints/keys in **Repository Variables** (or Environment Variables): `API_BASE_URL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`.

## 3. Semantic Versioning (`versionName` & `versionCode`)

- Base version lives in `pubspec.yaml` as `version: 1.0.0+1` (`1.0.0` = `versionName`, `1` = `versionCode`).
- `android/app/build.gradle.kts` binds `flutter.versionName` and `flutter.versionCode`, so CI/CD can override both at build time without editing `pubspec.yaml`:
  ```bash
  flutter build appbundle --release \
    --build-name=1.2.0 \
    --build-number=42
  ```
- `lib/services/app_metadata_service.dart` uses `package_info_plus` to read the active `versionName+versionCode` and `AppConfig.envBadgeLabel`, rendering it in the Technician Settings screen and every generated PDI report footer.
