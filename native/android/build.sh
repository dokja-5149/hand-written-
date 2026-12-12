#!/bin/bash
set -eu
root="$(cd "$(dirname "$0")/../.." && pwd)"
: "${PENROOM_KEYSTORE:?Use an absolute path to a signing keystore}"
: "${PENROOM_PASSWORD_FILE:?Use an absolute path to a password file}"
sdk="${BUILD_TOOLS:-$ANDROID_HOME/build-tools/35.0.0}"
jar="${ANDROID_JAR:-$ANDROID_HOME/platforms/android-35/android.jar}"
python3 "$root/package_app.py"
mkdir -p "$root/dist"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
cd "$work"
mkdir -p assets res/drawable classes dex
cp "$root/penroom-192.png" res/drawable/icon.png
python3 - "$root" <<'PY'
from pathlib import Path
import sys
root=Path(sys.argv[1])
html=(root/'Penroom.html').read_text()
js=(root/'native/android/mobile.js').read_text()
Path('assets/index.html').write_text(html.replace('</body>','<script>'+js+'</script></body>'))
PY
"$sdk/aapt2" compile --dir res -o res.zip
"$sdk/aapt2" link -I "$jar" --manifest "$root/native/android/AndroidManifest.xml" -A assets -o base.apk res.zip
if [ -n "${ECJ_JAR:-}" ]; then compiler=(java -jar "$ECJ_JAR"); else compiler=(javac); fi
"${compiler[@]}" -source 1.8 -target 1.8 -proc:none -classpath "$jar" -d classes "$root/native/android/MainActivity.java"
"$sdk/d8" --lib "$jar" --min-api 26 --output dex classes/studio/penroom/mobile/*.class
zip -qj base.apk dex/classes.dex
"$sdk/zipalign" -f 4 base.apk aligned.apk
apk="$root/dist/Penroom-Android.apk"
"$sdk/apksigner" sign --ks "$PENROOM_KEYSTORE" --ks-pass "file:$PENROOM_PASSWORD_FILE" --out "$apk" aligned.apk
"$sdk/apksigner" verify --verbose "$apk"
