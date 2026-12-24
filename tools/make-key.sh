#!/usr/bin/env bash
# Makes the Looper Zone signing key. Run once: bash tools/make-key.sh
set -euo pipefail
cd "$(dirname "$0")/.."
D=signing; K=$D/looper-zone-key.jks; T=$D/PASTE-THIS.txt
if [ -e "$K" ]; then echo "A key already exists in the signing folder. Nothing was changed."; exit 1; fi
if ! command -v keytool >/dev/null; then echo "Installing Java, please wait..."; sudo apt-get update -qq; sudo apt-get install -y -qq default-jre-headless >/dev/null; fi
echo "Choose a password. It stays hidden while you type."
while :; do
  read -rsp "Password (8 or more letters and numbers): " PW; echo
  [[ "$PW" =~ ^[A-Za-z0-9]{8,}$ ]] || { echo "Use only letters and numbers, 8 or more. Try again."; continue; }
  read -rsp "Type it again: " P2; echo
  [ "$PW" = "$P2" ] && break; echo "They do not match. Try again."
done
export PW; mkdir -p "$D"
keytool -genkeypair -keystore "$K" -storetype PKCS12 -alias looperzone -keyalg RSA -keysize 4096 -validity 18250 -dname "CN=Looper Zone, O=Looper Zone, C=IN" -storepass:env PW >/dev/null 2>&1
keytool -list -keystore "$K" -alias looperzone -storepass:env PW >/dev/null 2>&1
base64 -w0 "$K" > "$T"
echo; echo "DONE. Two files are in the 'signing' folder:"; echo "  looper-zone-key.jks  -> download and keep safe"; echo "  PASTE-THIS.txt       -> copy its text into the KEYSTORE_BASE64 secret"
