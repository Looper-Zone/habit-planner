# Habit Planner
- `src/`: edit the app here, then run `python3 build.py`. `looper-theme.css` is the shared theme for every app.
- `web/`: upload this folder to the website. iPhone users open it in Safari and choose Add to Home Screen.
- `android/`: Android wrapper with reminders and backup.

## Get the APK (free)
1. Create a GitHub repository and upload everything in this folder, including `.github`, to the `main` branch.
2. Open Actions > Build APK. When it finishes, download `habit-planner-apk`.

## Before public release
Without a release key, each build is signed with a temporary test key, so a new version will not install over the old one.
Create one key, keep a safe copy forever, and add these repository secrets: KEYSTORE_BASE64, KEYSTORE_PASSWORD, KEY_ALIAS.
Never upload the key file to the repository. Raise `versionCode` in `android/app/build.gradle` for every release.
