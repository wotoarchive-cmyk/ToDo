#!/usr/bin/env python3
"""Compare the certificate of an APK or keystore with the installed app's certificate.

Only certificates are read, never private keys. A keystore password, if needed,
is asked by openssl/keytool directly. Exit code: 0 match, 1 no match, 2 unreadable.
"""
import hashlib
import re
import shutil
import ssl
import struct
import subprocess
import sys

EXPECTED = "07015802ce482f58bb89299452d10e18fc90b6723e209ec18baf41a6e3d1927a"
PEM = re.compile(r"-----BEGIN CERTIFICATE-----.+?-----END CERTIFICATE-----", re.S)


def apk_certs(data):
    """First signer certificate of the APK Signature Scheme v2 or v3 blocks."""
    end = data.rfind(b"PK\x05\x06")
    central = struct.unpack_from("<I", data, end + 16)[0]
    if data[central - 16:central] != b"APK Sig Block 42":
        return []
    pos = central - struct.unpack_from("<Q", data, central - 24)[0]
    certs = []
    while pos < central - 24:
        length, block_id = struct.unpack_from("<QI", data, pos)
        if block_id in (0x7109871A, 0xF05368C0):
            # value: signers length, signer length, signed data length, digests, certificates
            block = data[pos + 12:pos + 8 + length]
            digests_len = struct.unpack_from("<I", block, 12)[0]
            start = 16 + digests_len
            cert_len = struct.unpack_from("<I", block, start + 4)[0]
            certs.append(block[start + 8:start + 8 + cert_len])
        pos += 8 + length
    return certs


def keystore_certs(path):
    commands = []
    if shutil.which("openssl"):
        commands.append(["openssl", "pkcs12", "-nokeys", "-in", path])
    if shutil.which("keytool"):
        commands.append(["keytool", "-list", "-rfc", "-keystore", path])
    for command in commands:
        out = subprocess.run(command, stdout=subprocess.PIPE, text=True).stdout
        found = [ssl.PEM_cert_to_DER_cert(p) for p in PEM.findall(out)]
        if found:
            return found
    return []


def main():
    if len(sys.argv) != 2:
        print("usage: check_signing_cert.py <file.apk | keystore>", file=sys.stderr)
        return 2
    path = sys.argv[1]
    try:
        with open(path, "rb") as f:
            data = f.read()
        certs = apk_certs(data) if path.lower().endswith(".apk") else keystore_certs(path)
    except (OSError, ValueError, struct.error) as error:
        print(f"UNREADABLE: {error}")
        return 2
    if not certs:
        print("UNREADABLE: no certificate found (wrong password or unsupported file)")
        return 2
    prints = [hashlib.sha256(c).hexdigest() for c in certs]
    for p in prints:
        print("certificate SHA-256:", p)
    if EXPECTED in prints:
        print("MATCH")
        return 0
    print("NO MATCH")
    return 1


if __name__ == "__main__":
    sys.exit(main())
