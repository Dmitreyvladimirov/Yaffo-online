"""Stops a release that holds anything private, unlicensed or too large. usage: audit.py <repository folder>"""
import hashlib, os, re, sys
from fnmatch import fnmatch

root = sys.argv[1] if len(sys.argv) > 1 else '.'
# every binary file needs a line here, with its licence; a new file fails until somebody has looked at it
KNOWN = {
    'public/img/map/air*.webp': 'drawn by tools/roofs.py',
    'public/img/bay/*.webp': 'own Blender renders over CC0 grain',
    'public/img/pbr/*.webp': 'Poly Haven, CC0',
    'public/img/real/player.webp': 'Microsoft Rocketbox, MIT, recoloured',
    'public/img/real/asphalt.webp': 'Poly Haven, CC0',
    'public/img/real/paving.webp': 'Poly Haven, CC0',
    'public/img/real/plaster.webp': 'Poly Haven, CC0',
    'public/img/real/sky.webp': 'Poly Haven, CC0',
    'public/img/real/slab.webp': 'Poly Haven, CC0',
    'public/img/real/stone.webp': 'Poly Haven, CC0',
    'public/img/trees/*.webp': 'own drawings; bark from Poly Haven, CC0',
    'public/img/people/*.webp': 'Microsoft Rocketbox, MIT',
    'public/img/shops/*.webp': 'Poly Haven, CC0, and own drawings',
    'public/data/cast/*.webp': 'own renders of the Rocketbox (MIT) and MakeHuman (CC0) characters',
    'public/img/stone/*.webp': 'Poly Haven, CC0',
    'public/data/hero-magic/*.webp': 'MakeHuman community assets, CC0, recoloured',
    'public/img/sabil-letters.webp': 'drawn over a photograph by Godot13, CC BY-SA 4.0',
    'public/data/hero/*.webp': 'MakeHuman community assets, CC0, recoloured',
    'public/data/real/people/*.webp': 'MakeHuman community assets, CC0, recoloured',
    'public/og.jpg': 'screenshot of the game',
    'docs/*.jpg': 'screenshots of the game',
}
AERIAL = {'057aed6f10c122074c6a7e53b2ed1c79ebc6055317e3c1e8d0239d70e150e1a8', 'db41fa294e165843de6975eada540f1b2c4c1e5c918689b5e662162648887150'}  # sha256 of files that must never return
BINARY = ('.webp', '.png', '.jpg', '.jpeg', '.gif', '.mp3', '.ogg', '.wav', '.mp4', '.glb', '.fbx', '.pdf', '.zip', '.ttf', '.woff2')
# Russian belongs only in the translations of the game, never in comments, tools or documents
RULES = {
    'private path': r'/mnt/|/home/user|/root/|/Users/',
    'private link': r'claude\.ai/(?!code\b)|chan_01|cmsg_01',
    'e-mail address': r'[\w.+-]{1,64}@[\w-]{1,64}\.(?:com|net|org|il|ru)\b',
    'key or token': r'(?:AKIA[0-9A-Z]{16}|gh[pousr]_\w{30,}|sk-[\w-]{20,}|MLY\|\d+|AIza[\w-]{30,}|-----BEGIN [A-Z ]*PRIVATE KEY|access_token=\w)',
    'phone number': r'(?<![\d.])0(?:5\d|[23489]|7\d)-\d{7}(?!\d)',
    'film or book franchise': r'(?i)hogwarts|harry.?potter|gryffindor|slytherin|quidditch|wizarding world|rockstar games',
}
# radio and city sounds: each file has to be named in the credits next to it
credits = ''.join(open(p, encoding='utf-8').read() for p in (f'{root}/public/radio/{n}' for n in ('CREDITS-music.md', 'CREDITS-sounds.md', 'stations.json')) if os.path.exists(p))
bad, total = [], 0
for folder, dirs, files in os.walk(root):
    dirs[:] = [x for x in dirs if x not in ('.git', 'node_modules')]
    for f in files:
        full = os.path.join(folder, f)
        rel = os.path.relpath(full, root).replace(os.sep, '/')
        size = os.path.getsize(full)
        total += size
        if size > 25 * 2 ** 20:
            bad.append((rel, 'over 25 MiB, the limit of Cloudflare Pages'))
        data = open(full, 'rb').read()
        if rel.lower().endswith(BINARY):
            name = os.path.basename(rel)   # tracks are named in stations.json by id, sounds by file name
            radio = rel.startswith('public/radio/') and (f'| {name} |' in credits or ('/speech/' in rel and f'| {name[:3]}*.mp3' in credits) or ('/speech/' in rel and f' {name[:3]}*.mp3' in credits) or f'"{os.path.splitext(name)[0]}"' in credits)
            if not radio and not any(fnmatch(rel, k) for k in KNOWN):
                bad.append((rel, 'no licence on record in tools/audit.py'))
            if hashlib.sha256(data).hexdigest() in AERIAL:
                bad.append((rel, 'the municipal aerial photo'))
            if b'Exif\0' in data[:4000] or b'GPSLatitude' in data:   # content credentials (C2PA) may stay, they name the tool only
                bad.append((rel, 'carries camera metadata'))
            continue
        if rel in ('tools/audit.py',) or rel.startswith('public/vendor/'):
            continue
        text = data.decode('utf-8', 'replace')
        code = rel.startswith(('public/js/', 'public/radio/'))
        for i, line in enumerate(text.splitlines(), 1):
            if re.search('[\u0400-\u04ff]', line) and (not code or re.match(r'\s*(//|/?\*)', line)):
                bad.append((f'{rel}:{i}', 'Russian outside the translations'))
        for name, rule in RULES.items():
            if name == 'e-mail address' and ('@' not in text or rel.startswith('public/js/lib/')):
                continue        # quick way out for megabytes of packed numbers; authors sign their own libraries
            for m in list(re.finditer(rule, text))[:3]:
                bad.append((f'{rel}:{text.count(chr(10), 0, m.start()) + 1}', f'{name}: {m.group(0)[:60]}'))
for b in bad:
    print('FAIL', *b)
print(f'{len(bad)} problems, {total / 2 ** 20:.1f} MiB')
sys.exit(bool(bad))
