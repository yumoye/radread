#!/usr/bin/env python3
"""Download the images and chest X-ray case text (about 0.5 GB) and verify them.
Usage: python3 fetch_data.py [SITE_URL]      Safe to rerun: finished files are skipped."""
import hashlib, os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.abspath(__file__))
SITE = (sys.argv[1] if len(sys.argv) > 1 else 'https://radread.biomedcloud.org').rstrip('/')


def fetch(line):
    want, path, url = line.split()
    dst = os.path.join(ROOT, path)
    if os.path.exists(dst):
        with open(dst, 'rb') as f:
            if hashlib.sha256(f.read()).hexdigest() == want:
                return None
    try:
        req = urllib.request.Request(f'{SITE}/{url}', headers={'User-Agent': 'radread-fetch'})
        with urllib.request.urlopen(req, timeout=60) as r:
            data = r.read()
    except OSError as e:
        return f'{path}: {e}'
    if hashlib.sha256(data).hexdigest() != want:
        return f'{path}: checksum mismatch'
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    with open(dst + '.part', 'wb') as f:
        f.write(data)
    os.replace(dst + '.part', dst)
    return None


with open(os.path.join(ROOT, 'data.sha256')) as f:
    lines = f.read().splitlines()
with ThreadPoolExecutor(8) as pool:
    bad = [e for e in pool.map(fetch, lines) if e]
print(f'{len(lines) - len(bad)}/{len(lines)} files ready')
if bad:
    sys.exit('\n'.join(bad[:20]))
