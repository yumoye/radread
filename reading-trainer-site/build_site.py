#!/usr/bin/env python3
"""Build the complete static site (home page, xray, ct, ct2, mri).
Usage: python3 build_site.py OUTPUT_DIR      Needs Pillow. Source files are not changed."""
import io, os, re, sys, json, subprocess, tempfile, shutil
from PIL import Image, ImageOps
H = os.path.dirname(os.path.abspath(__file__)) + '/'
SRC = os.path.normpath(os.environ.get('TRAINER_SRC') or H + '../reading-trainer') + '/'  # may point to a local copy
OUT = os.path.abspath(sys.argv[1]) + '/'
DIR = {'x': 'xray', 'c': 'ct', 'c2': 'ct2', 'm': 'mri'}
os.makedirs(OUT, exist_ok=True)

def sub(s, pat, rep, n=1):
    s, k = re.subn(pat, lambda m: rep, s, flags=re.S)
    assert k == n, (pat, k)
    return s

# 1. Build the four training pages with links that work inside the site, using a temporary pages.json
with tempfile.TemporaryDirectory(dir=os.path.dirname(OUT.rstrip('/'))) as T:
    for f in os.listdir(SRC):
        if f not in ('pages.json', 'build.py'):
            os.symlink(SRC + f, T + '/' + f)
    shutil.copyfile(SRC + 'build.py', T + '/build.py')
    cfg = json.load(open(SRC + 'pages.json'))
    old = [u for u in cfg['urls'].values() if u.startswith('http')]
    cfg['urls'] = {k: f'../{d}/' for k, d in DIR.items()}
    json.dump(cfg, open(T + '/pages.json', 'w'))
    subprocess.run([sys.executable, T + '/build.py', T + '/o'], check=True)
    for k, d in DIR.items():
        shutil.rmtree(OUT + d, ignore_errors=True)
        shutil.move(f'{T}/o/{k}', OUT + d)

# 2. Changes to each page
# Menu sections: page, anchor, Chinese and English names, case count, thumbnail (file, sheet, slice). cover=False keeps the full frame, for datasets that do not allow derivatives
MENU = [
    ('x', 'X 线', 'X-ray', '#xray', [
        ('x', 'read', '胸部', 'Chest', 25, 'img/CXR2910_IM-1314-1001.png', None, None, False),
        ('x', 'bone', '骨与关节', 'Bones and joints', 20, 'img/bn-knee.jpg', None, None, True),
        ('x', 'wrist', '儿童腕关节', 'Pediatric wrist', 10, 'img/wr-nor-1.jpg', None, None, True),
        ('x', 'breast', '乳腺', 'Breast', 14, 'img/mg-den-1.webp', None, None, True),
        ('x', 'dental', '牙与颌骨', 'Teeth and jaws', 9, 'img/dn-pa.jpg', None, None, True)]),
    ('c', 'CT', 'CT', '#ctscan', [
        ('c', 'ct', '胸部', 'Chest', 10, 'ct/norm2/m01.webp', 0, 14, True),
        ('c', 'head', '头颅', 'Head', 11, 'ct/hd-norm/s01.webp', 0, 8, True),
        ('c', 'abdomen', '腹部', 'Abdomen', 10, 'ct/ab-norm/s01.webp', 0, 4, True),
        ('c2', 'spine', '脊柱', 'Spine', 10, 'ct/sp-norm/g00.webp', 1, 1, True),
        ('c2', 'pelvis', '骨盆', 'Pelvis', 9, 'ct/pv-norm/r00.webp', 2, 9, True),
        ('c2', 'kidney', '肾脏', 'Kidneys', 8, 'ct/kd-norm/c00.webp', 2, 6, True)]),
    ('m', 'MRI', 'MRI', '#mri', [
        ('m', 'brain-mri', '脑', 'Brain', 12, 'ct/mb-neg/f00.webp', 0, 13, True),
        ('m', 'spine-mri', '腰椎', 'Lumbar spine', 7, 'ct/ls-237/t00.webp', 0, 7, True),
        ('m', 'knee', '膝关节', 'Knee', 8, 'ct/kn-nor/k00.webp', 0, 13, False),
        ('m', 'prostate', '前列腺', 'Prostate', 9, 'ct/pr-nor/u00.webp', 0, 9, True),
        ('m', 'liver', '肝脏', 'Liver', 11, 'ct/lv-nor/v00.webp', 1, 8, True),
        ('m', 'uterus', '子宫', 'Uterus', 8, 'ct/ut-one/u00.webp', 0, 13, True)])]
DESC = {'x': 'Practice reading 78 X-ray cases: chest, bones and joints, pediatric wrist, breast and teeth.',
        'c': 'Practice reading 31 CT cases: chest, head and abdomen.', 'c2': 'Practice reading 27 CT cases: spine, pelvis and kidneys.',
        'm': 'Practice reading 55 MRI cases: brain, lumbar spine, knee, prostate, liver and uterus.'}
CHEVRON = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>'

def header(k):
    """Shared page header: logo, menu and language switch. k is empty for the home page."""
    up = '../' if k else ''
    def t(zh, en):
        return f'<span data-zh="{zh}" data-en="{en}">{en}</span>'
    out = []
    for m, zh, en, top, parts in MENU:
        own = k[:1] == m
        thumbs = ''.join(
            f'<a href="{"" if j == k else up + DIR[j] + "/"}#{h}"><i><img src="{up}thumb/{j}-{h}.webp" width="360" height="240" loading="lazy" alt=""></i>'
            f'<b>{t(z, e)}<small data-zh="{n} 例" data-en="{n} cases">{n} cases</small></b></a>' for j, h, z, e, n, *_ in parts)
        out.append(f'<li><a class="item" href="{top if own else up + DIR[m] + "/"}" aria-expanded="false" aria-controls="menu-{m}">{t(zh, en)}{CHEVRON}</a>'
                   f'<div class="drop" id="menu-{m}"><div class="thumbs" style="--n:{len(parts)}">{thumbs}</div></div></li>')
    def plain(url, zh, en):
        return f'<li><a class="item" href="{url}">{t(zh, en)}</a></li>'
    out.append(plain('#fix' if k == 'x' else up + 'xray/#fix', '报告改错', 'Find the error'))
    if k:
        out.append(plain('#basis', '依据与说明', 'Evidence'))
        act = f'<a class="act" href="#score">{t("成绩", "Results")}</a>'
    else:
        out.insert(0, plain('#about', '平台介绍', 'About'))
        act = f'<a class="act" href="xray/">{t("开始阅片", "Start reading")}<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>'
    return (f'<header class="top"><div class="hbar"><div class="glass"></div><div class="sheet"></div>'
            f'<a class="logo" href="{up or "./"}" data-zh-label="RadRead 首页" data-en-label="RadRead home" aria-label="RadRead home"><img src="{up}mark.svg" alt="" width="34" height="34"><span>RadRead</span></a>'
            '<nav class="menu" id="menu" data-zh-label="主菜单" data-en-label="Main menu" aria-label="Main menu"><ul>' + ''.join(out) + f'</ul>{act}</nav>'
            '<div id="lang" role="group" aria-label="语言 Language"><button data-lang="en" lang="en">EN</button><button data-lang="zh" lang="zh">中文</button></div>'
            '<button class="burger" aria-controls="menu" aria-expanded="false" data-zh-label="菜单" data-en-label="Menu" aria-label="Menu"><i></i><i></i></button></div></header><div class="veil"></div>')

for k, d in DIR.items():
    p = OUT + d + '/'
    s = open(p + 'index.html').read()
    # Load web fonts without blocking; system fonts are used if they are unavailable
    s = sub(s, r'<link rel="stylesheet" href="https://fonts', '<link rel="icon" href="../favicon.svg"><link rel="stylesheet" media="print" onload="this.media=\'all\'" href="https://fonts')
    h1 = re.search(r'<h1 data-zh="[^>]*>.*?</h1>', s)[0].replace('<h1 ', '<h1 class="vh" ')
    s = sub(s, r'<header>.*?</header>\n<main>', header(k) + '\n<main>' + h1)
    s = sub(s, r'</style></head>', '</style><link rel="stylesheet" href="../nav.css"></head>')
    s = sub(s, r'</body>', '<script src="../nav.js"></script></body>') if '</body>' in s else s + '<script src="../nav.js"></script>\n'
    if k == 'x':  # figshare now lists a license
        s = sub(s, r'数据页没有列出标准许可，只写明仅限研究和教育用途。', '数据页标注的许可为 <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>，说明文字另写明仅限研究和教育用途。')
        s = sub(s, r'The data page lists no standard license and states that use is limited to research and education\.', 'The data page lists <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, and its description limits use to research and education.')
    if k == 'm':
        s = sub(s, r'论文许可为 CC BY 4\.0，数据下载页没有写明许可名称，对外发布前请先核实。', '论文和数据下载页标注的许可都是 <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>。')
        s = sub(s, r'The paper is licensed CC BY 4\.0\. The download page does not name a license, so check it before any public release\.', 'The paper and the data page are both licensed <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.')
    # Write English into the static HTML so the page does not flash Chinese first
    s = re.sub(r'(data-zh="[^"]*" data-en="([^"]*)"[^>]*>)[^<]*<', lambda m: m[1] + m[2] + '<', s)
    s = re.sub(r'(data-zh-label="[^"]*" data-en-label="([^"]*)" aria-label=")[^"]*"', lambda m: m[1] + m[2] + '"', s)
    s = sub(s, '<html lang="zh-CN">', '<html lang="en">')
    s = sub(s, '<div data-only="zh">', '<div data-only="zh" lang="zh-CN" hidden>')
    s = sub(s, '<div data-only="en" lang="en" hidden>', '<div data-only="en" lang="en">')
    s = sub(s, '<title>.*?</title>', '<title>' + re.search(r'<h1 [^>]*>(.*?)</h1>', s)[1] + '</title>')
    s = sub(s, '<meta name="description" content="[^"]*">', f'<meta name="description" content="{DESC[k]} Read each case alone, write the report, then check the AI prompts. English and Chinese.">')
    open(p + 'index.html', 'w').write(s)
    # The site has no records from before the pages were split, so drop the import/copy option
    a = open(p + 'app.js').read()
    a = sub(a, r'\n  \$\{PAGE==="x"\?otherRec\(\)\.length\?.*?id="impmsg" role="status"></p>`\}`;', '`;')
    # Keep the browser tab title in the chosen language
    L = '  document.querySelectorAll("[data-zh]").forEach(e=>e.textContent=e.dataset[LANG]);\n'
    assert a.count(L) == 1
    a = a.replace(L, L + '  document.title=document.querySelector("h1").textContent;\n')
    # Default to English and remember a manual choice
    x = '/^zh/i.test(navigator.language||"zh")?"zh":"en"'
    assert a.count(x) == 1
    a = a.replace(x, '"en"')
    # The knee dataset gives no slice spacing
    for x, y in (('层，层距 ${(A||c).mm} mm`', '层${(A||c).mm?`，层距 ${(A||c).mm} mm`:""}`'), ('${nn}, ${(A||c).mm} mm apart`', '${nn}${(A||c).mm?`, ${(A||c).mm} mm apart`:""}`')):
        assert a.count(x) == 1, x
        a = a.replace(x, y)
    open(p + 'app.js', 'w').write(a)

# 3. Home page
os.makedirs(OUT + 'thumb', exist_ok=True)
def sheet(f, n):
    """An image file holds several sheets back to back; return sheet n."""
    b = open(SRC + f, 'rb').read()
    for _ in range(n):
        z = 8 + int.from_bytes(b[4:8], 'little')
        b = b[z + (z & 1):]
    return Image.open(io.BytesIO(b)).convert('RGB')
for *_, parts in MENU:
    for j, h, _, _, _, f, n, i, cover in parts:
        im = Image.open(SRC + f).convert('RGB') if n is None else sheet(f, n)
        if n is not None:
            w = im.width // 4
            im = im.crop((i % 4 * w, i // 4 * w, i % 4 * w + w, i // 4 * w + w))
        if cover:
            im = im.crop(im.convert('L').point(lambda v: 255 * (v > 24)).getbbox())
            im = ImageOps.fit(im, (360, 240), Image.LANCZOS)
        else:
            im = ImageOps.pad(im, (360, 240), Image.LANCZOS)
        im.save(f'{OUT}thumb/{j}-{h}.webp', quality=82)
# Scrollable abdominal CT on the home page: 30 of 270 slices, evenly spaced, in a 6x5 grid
F = Image.new('RGB', (6 * 480, 5 * 480))
sheets = {}
for i in range(30):
    z = round(i * 269 / 29)
    g = z // 16
    if g not in sheets:
        sheets[g] = sheet(f'ct/ab-norm/s0{g // 6}.webp', g % 6)
    im, w, q = sheets[g], sheets[g].width // 4, z % 16
    F.paste(im.crop((q % 4 * w, q // 4 * w, q % 4 * w + w, q // 4 * w + w)).resize((480, 480), Image.LANCZOS), (i % 6 * 480, i // 6 * 480))
F.save(OUT + 'thumb/scroll.webp', quality=60, method=6)
for f in os.listdir(H + 'web/shots'):
    shutil.copyfile(H + 'web/shots/' + f, OUT + 'thumb/' + f)
for f in ('favicon.svg', 'mark.svg', 'nav.css', 'nav.js', '404.html'):
    shutil.copyfile(H + 'web/' + f, OUT + f)
ALT = {'read': ('报告输入框，已写好所见和印象', 'Report boxes with findings and impression filled in'),
       'check': ('一条 AI 提示被否定，并选了理由', 'An AI prompt that has been rejected with a reason'),
       'review': ('判断正确，没有被 AI 带偏，下面是点评', 'A correct answer with the comment below it')}
def cases():
    out = ''
    for m, zh, en, _, parts in MENU:
        n = sum(x[4] for x in parts)
        a = ''.join(f'<a href="{DIR[j]}/#{h}"><i><img src="thumb/{j}-{h}.webp" width="360" height="240" loading="lazy" alt=""></i>'
                    f'<b><span data-zh="{z}">{e}</span><small data-zh="{c} 例">{c} cases</small></b></a>' for j, h, z, e, c, *_ in parts)
        out += f'<div class="mod"><h3><span data-zh="{zh}">{en}</span><small data-zh="{n} 例">{n} cases</small></h3><div class="thumbs">{a}</div></div>'
    return out
s = open(H + 'web/index.html').read()
s = sub(s, '<!--HEADER-->', header(''))
s = sub(s, '<!--CASES-->', cases())
for f, (zh, en) in ALT.items():
    s = sub(s, f'<!--SHOT {f}-->', ''.join(f'<img class="{g}" src="thumb/{f}-{g}.webp" width="SIZEW" height="660" loading="lazy" alt="{t}">' for g, t in (('en', en), ('zh', zh)))
            .replace('SIZEW', str(Image.open(H + f'web/shots/{f}-en.webp').width)))
open(OUT + 'index.html', 'w').write(s)
n = sum(len(x) for _, _, x in os.walk(OUT))
print(n, 'files', round(sum(os.path.getsize(os.path.join(r, f)) for r, _, x in os.walk(OUT) for f in x) / 1e6), 'MB')
left = [os.path.join(r, f) for r, _, x in os.walk(OUT) for f in x if f.endswith(('.html', '.js')) and any(u in open(os.path.join(r, f)).read() for u in old)]
assert not left, left
