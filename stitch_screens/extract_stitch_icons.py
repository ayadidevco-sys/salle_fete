import hashlib
import json
import re
import urllib.error
import urllib.request
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
HTML_DIR = BASE_DIR / "stitch_screens"
OUT_DIR = BASE_DIR / "extracted_icons"
PH_DIR = OUT_DIR / "phosphor"
MS_DIR = OUT_DIR / "material_symbols"
SVG_DIR = OUT_DIR / "custom_svgs"

(PH_DIR / "regular").mkdir(parents=True, exist_ok=True)
(PH_DIR / "fill").mkdir(parents=True, exist_ok=True)
MS_DIR.mkdir(parents=True, exist_ok=True)
SVG_DIR.mkdir(parents=True, exist_ok=True)

PH_HTML_REGEX = re.compile(
    r'class=["\']([^"\']*\bph(?:-(?:fill|bold|light|thin|duotone))?\b[^"\']*)["\']',
    re.IGNORECASE,
)
PH_JS_OBJ_REGEX = re.compile(r"cls\s*:\s*['\"]ph-([a-z0-9-]+)['\"]([^}]*)", re.IGNORECASE)
MS_REGEX = re.compile(
    r'<(?P<tag>span|i)\b(?P<attrs>[^>]*class=["\'][^"\']*\bmaterial-symbols-(?P<style>outlined|rounded|sharp)\b[^"\']*["\'][^>]*)>(?P<name>[^<]+)</(?P=tag)>',
    re.IGNORECASE | re.DOTALL,
)
SVG_REGEX = re.compile(r"<svg\b[^>]*>.*?</svg>", re.IGNORECASE | re.DOTALL)
IGNORED_PH_NAMES = {"fill", "bold", "light", "thin", "duotone", "regular"}

phosphor_icons = {}
material_icons = {}
custom_svgs = {}
manifest = {}


def add_phosphor(weight, name, screen_name):
    if not name or name in IGNORED_PH_NAMES or not re.fullmatch(r"[a-z0-9-]+", name):
        return
    key = (weight, name)
    phosphor_icons.setdefault(key, set()).add(screen_name)
    label = f"ph_{name}" if weight == "regular" else f"ph_{name}_{weight}"
    if label not in manifest[screen_name]["phosphor"]:
        manifest[screen_name]["phosphor"].append(label)


for html_file in sorted(HTML_DIR.rglob("*.html")):
    content = html_file.read_text(encoding="utf-8", errors="ignore")
    screen_name = html_file.relative_to(HTML_DIR).as_posix()
    manifest[screen_name] = {"phosphor": [], "material_symbols": [], "custom_svgs": []}

    for m in PH_HTML_REGEX.finditer(content):
        tokens = m.group(1).strip().split()
        weight = "regular"
        for t in tokens:
            if t in {"ph-fill", "ph-bold", "ph-light", "ph-thin", "ph-duotone"}:
                weight = t[3:]
        for t in tokens:
            if t.startswith("ph-"):
                add_phosphor(weight, t[3:].lower(), screen_name)

    for m in PH_JS_OBJ_REGEX.finditer(content):
        icon_name = m.group(1).lower()
        rest = m.group(2) or ""
        add_phosphor("regular", icon_name, screen_name)
        if re.search(r"activeDemo\s*:\s*true", rest, re.IGNORECASE):
            add_phosphor("fill", icon_name, screen_name)

    for m in MS_REGEX.finditer(content):
        style = m.group("style").lower()
        name = re.sub(r"\s+", "_", m.group("name").strip().lower())
        if not re.fullmatch(r"[a-z0-9_]+", name):
            continue
        filled = bool(re.search(r"['\"]?FILL['\"]?\s+1\b|\bfill-1\b", m.group("attrs"), re.IGNORECASE))
        material_icons.setdefault((style, name, filled), set()).add(screen_name)
        res_name = f"ic_{name}_{style}{'_filled' if filled else ''}"
        if res_name not in manifest[screen_name]["material_symbols"]:
            manifest[screen_name]["material_symbols"].append(res_name)

    for svg_match in SVG_REGEX.finditer(content):
        svg_code = svg_match.group(0).strip()
        if "xmlns=" not in svg_code:
            svg_code = svg_code.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"', 1)
        digest = hashlib.sha1(svg_code.encode("utf-8")).hexdigest()[:8]
        if digest not in custom_svgs:
            filename = f"ic_custom_{len(custom_svgs) + 1:02d}_{digest}.svg"
            (SVG_DIR / filename).write_text(svg_code, encoding="utf-8")
            custom_svgs[digest] = {"file": filename, "screens": set()}
        custom_svgs[digest]["screens"].add(screen_name)
        fname = custom_svgs[digest]["file"]
        if fname not in manifest[screen_name]["custom_svgs"]:
            manifest[screen_name]["custom_svgs"].append(fname)

failed = []
for weight, name in sorted(phosphor_icons.keys()):
    asset_file = f"{name}.svg" if weight == "regular" else f"{name}-{weight}.svg"
    target_dir = PH_DIR / weight
    target_dir.mkdir(parents=True, exist_ok=True)
    target = target_dir / asset_file
    if target.exists():
        continue
    url = f"https://cdn.jsdelivr.net/npm/@phosphor-icons/core@2.1.1/assets/{weight}/{asset_file}"
    try:
        urllib.request.urlretrieve(url, target)
    except urllib.error.URLError as err:
        failed.append({"icon": f"{weight}/{asset_file}", "url": url, "error": str(err)})

for style, name, filled in sorted(material_icons.keys()):
    variant = "fill1" if filled else "default"
    url = f"https://fonts.gstatic.com/s/i/short-term/release/materialsymbols{style}/{name}/{variant}/24px.svg"
    res_name = f"ic_{name}_{style}{'_filled' if filled else ''}.svg"
    target = MS_DIR / res_name
    if target.exists():
        continue
    try:
        urllib.request.urlretrieve(url, target)
    except urllib.error.URLError as err:
        failed.append({"icon": res_name, "url": url, "error": str(err)})

report = {
    "total_phosphor_icon_variants": len(phosphor_icons),
    "total_material_symbols": len(material_icons),
    "total_custom_svgs": len(custom_svgs),
    "failed_downloads": failed,
    "by_screen": manifest,
}
(OUT_DIR / "icons_manifest.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
print(f"Done: {len(phosphor_icons)} Phosphor variants, {len(material_icons)} Material Symbols, {len(custom_svgs)} custom SVGs.")
