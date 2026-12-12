# Offline apps

Both builds use the current editor from package_app.py and store drafts separately from the browser. Export important pages before removing an app. Run the following from the repository root with Bash and Python 3.

## Windows x64

Install Go 1.24.4 or newer and put the Go bin directory on PATH.

```sh
go install github.com/akavel/rsrc@v0.10.2
bash native/windows/build.sh
```

Run dist/Penroom-Windows-x64.exe on Windows with Microsoft Edge WebView2 Runtime installed. The app stores its editor, runtime profile and dependency notices under %LOCALAPPDATA%/Penroom/Desktop. The build is unsigned.

## Android 8 and newer

Use a current Android System WebView. Build with a JDK, zip and the Android SDK platform 35 and build tools 35.0.0. Set ANDROID_HOME to the SDK directory. Use a single-key keystore with matching key and store passwords. Keep both files outside the repository.

```sh
export PENROOM_KEYSTORE="$HOME/penroom.jks"
export PENROOM_PASSWORD_FILE="$HOME/penroom-password"
bash native/android/build.sh
```

The verified package is dist/Penroom-Android.apk. Keep the same private signing key and increase versionCode in AndroidManifest.xml for updates. A different key requires removing the previous build, which deletes local drafts.
