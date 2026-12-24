# Habit Planner
- `src/`: edit the app here, then run `python3 build.py`. `looper-theme.css` is the shared theme for every app.
- `web/`: upload this folder to the website. iPhone users open it in Safari and choose Add to Home Screen.
- `android/`: Android wrapper with reminders and backup.

## Get the APK (free)
1. Create a GitHub repository and upload everything in this folder, including `.github`, to the `main` branch.
2. Open Actions > Build APK. When it finishes, download `habit-planner-apk`.

## Release key
Run `bash tools/make-key.sh` once (GitHub Codespaces works). Keep `looper-zone-key.jks` and its password safe in two places.
Repository secrets: `KEYSTORE_BASE64` (text of PASTE-THIS.txt) and `KEYSTORE_PASSWORD`.
Without them each build uses a temporary test key and must not be published. Never upload the key file to the repository.
Raise `versionCode` in `android/app/build.gradle` for every release.
