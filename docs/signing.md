# Signing: checking a recovered keystore

An update installs over the current app only if it is signed with the same certificate.

| Item | Value |
| --- | --- |
| Package ID | `com.lore.todo` |
| Certificate | `CN=Android Debug, O=Android, C=US`, valid from 2026-11-07 (UTC) |
| Certificate SHA-256 | `07:01:58:02:CE:48:2F:58:BB:89:29:94:52:D1:0E:18:FC:90:B6:72:3E:20:9E:C1:8B:AF:41:A6:E3:D1:92:7A` |

The fingerprint is public information: it is contained in every APK.

## What to recover

The file `debug.keystore` from the `.android` folder of the Windows user account that built the installed app (`%USERPROFILE%\.android\debug.keystore`). A copy from a disk image or a file backup of that PC works too. A `debug.keystore` from any other machine does not.

## Procedure

1. Copy the file to a folder **outside** this repository. Never commit it, attach it or send it by chat or email.
2. Compare the certificate:

   ```bash
   python3 scripts/check_signing_cert.py /path/to/debug.keystore
   ```

   The tool asks for the keystore password (debug keystores use the standard Android one, documented in the Android app signing guide). The script does not read, store or print it, and extracts certificates only, never the private key.
3. Continue only on `MATCH`. On `NO MATCH`, do not use the file to build.
4. Before installing any new APK, check it too:

   ```bash
   python3 scripts/check_signing_cert.py app-debug.apk
   ```

On the Windows PC itself, `keytool -list -v -keystore "%USERPROFILE%\.android\debug.keystore"` shows the same `SHA256` line (`keytool` ships with Android Studio, in `jbr\bin`).

## Until the key is verified

- Do not run a debug build to install on the phone: Gradle would create a new keystore.
- Do not uninstall the app or clear its data.
