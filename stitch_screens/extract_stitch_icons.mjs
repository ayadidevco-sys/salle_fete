import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const HTML_DIR = path.join(__dirname, 'stitch_screens');
const OUT_DIR = path.join(__dirname, 'extracted_icons');
const PH_REG_DIR = path.join(OUT_DIR, 'phosphor', 'regular');
const PH_FILL_DIR = path.join(OUT_DIR, 'phosphor', 'fill');
const PH_OTHER_DIR = path.join(OUT_DIR, 'phosphor');
const MS_DIR = path.join(OUT_DIR, 'material_symbols');
const SVG_DIR = path.join(OUT_DIR, 'custom_svgs');

for (const d of [PH_REG_DIR, PH_FILL_DIR, MS_DIR, SVG_DIR]) {
  fs.mkdirSync(d, { recursive: true });
}

function walkHtml(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkHtml(full));
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.html')) {
      results.push(full);
    }
  }
  return results.sort();
}

// Match Phosphor classes in HTML tags: class="ph ph-calendar-blank" or class="ph-fill ph-squares-four"
const PH_HTML_REGEX = /class=["']([^"']*\bph(?:-(?:fill|bold|light|thin|duotone))?\b[^"']*)["']/gi;
// Match Phosphor class entries in JS arrays (e.g. iconography sheet: cls: 'ph-squares-four', activeDemo: true)
const PH_JS_OBJ_REGEX = /cls\s*:\s*['"]ph-([a-z0-9-]+)['"]([^}]*)/gi;
// Match Material Symbols
const MS_REGEX = /<(span|i)\b([^>]*class=["'][^"']*\bmaterial-symbols-(outlined|rounded|sharp)\b[^"']*["'][^>]*)>([^<]+)<\/\1>/gi;
// Match inline SVGs
const SVG_REGEX = /<svg\b[^>]*>[\s\S]*?<\/svg>/gi;

const IGNORED_PH_NAMES = new Set(['fill', 'bold', 'light', 'thin', 'duotone', 'regular']);

const phosphorIcons = new Map(); // key: `${weight}:${name}` -> Set(screens)
const materialIcons = new Map(); // key: `${style}:${name}:${filled}` -> Set(screens)
const customSvgs = new Map();    // digest -> { file, screens: Set }
const manifest = {};

function addPhosphor(weight, name, screenName) {
  if (!name || IGNORED_PH_NAMES.has(name) || !/^[a-z0-9-]+$/.test(name)) return;
  const key = `${weight}:${name}`;
  if (!phosphorIcons.has(key)) phosphorIcons.set(key, new Set());
  phosphorIcons.get(key).add(screenName);

  const label = weight === 'regular' ? `ph_${name}` : `ph_${name}_${weight}`;
  if (!manifest[screenName].phosphor.includes(label)) {
    manifest[screenName].phosphor.push(label);
  }
}

const htmlFiles = walkHtml(HTML_DIR);
console.log(`Scanning ${htmlFiles.length} Stitch HTML files...`);

for (const htmlFile of htmlFiles) {
  const content = fs.readFileSync(htmlFile, 'utf8');
  const screenName = path.relative(HTML_DIR, htmlFile).replace(/\\/g, '/');
  manifest[screenName] = { phosphor: [], material_symbols: [], custom_svgs: [] };

  // 1a. Extract Phosphor icons from HTML class attributes
  for (const m of content.matchAll(PH_HTML_REGEX)) {
    const tokens = m[1].trim().split(/\s+/);
    let weight = 'regular';
    for (const t of tokens) {
      if (t === 'ph-fill') weight = 'fill';
      else if (t === 'ph-bold') weight = 'bold';
      else if (t === 'ph-light') weight = 'light';
      else if (t === 'ph-thin') weight = 'thin';
      else if (t === 'ph-duotone') weight = 'duotone';
    }
    for (const t of tokens) {
      if (t.startsWith('ph-')) {
        const iconName = t.slice(3).toLowerCase();
        if (!IGNORED_PH_NAMES.has(iconName)) {
          addPhosphor(weight, iconName, screenName);
        }
      }
    }
  }

  // 1b. Extract Phosphor icons from JS data arrays (Iconography sheet)
  for (const m of content.matchAll(PH_JS_OBJ_REGEX)) {
    const iconName = m[1].toLowerCase();
    const rest = m[2] || '';
    addPhosphor('regular', iconName, screenName);
    if (/activeDemo\s*:\s*true/i.test(rest)) {
      addPhosphor('fill', iconName, screenName);
    }
  }

  // 2. Extract Material Symbols (fallback if any screen uses them)
  for (const m of content.matchAll(MS_REGEX)) {
    const attrs = m[2];
    const style = m[3].toLowerCase();
    const name = m[4].trim().toLowerCase().replace(/\s+/g, '_');
    if (!/^[a-z0-9_]+$/.test(name)) continue;
    const filled = /['"]?FILL['"]?\s+1\b|\bfill-1\b/i.test(attrs);
    const key = `${style}:${name}:${filled ? '1' : '0'}`;
    if (!materialIcons.has(key)) materialIcons.set(key, new Set());
    materialIcons.get(key).add(screenName);

    const resName = `ic_${name}_${style}${filled ? '_filled' : ''}`;
    if (!manifest[screenName].material_symbols.includes(resName)) {
      manifest[screenName].material_symbols.push(resName);
    }
  }

  // 3. Extract & deduplicate inline SVGs
  for (const m of content.matchAll(SVG_REGEX)) {
    let svgCode = m[0].trim();
    if (!svgCode.includes('xmlns=')) {
      svgCode = svgCode.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    }
    const digest = crypto.createHash('sha1').update(svgCode).digest('hex').slice(0, 8);
    if (!customSvgs.has(digest)) {
      const filename = `ic_custom_${String(customSvgs.size + 1).padStart(2, '0')}_${digest}.svg`;
      fs.writeFileSync(path.join(SVG_DIR, filename), svgCode, 'utf8');
      customSvgs.set(digest, { file: filename, screens: new Set() });
    }
    customSvgs.get(digest).screens.add(screenName);
    const fname = customSvgs.get(digest).file;
    if (!manifest[screenName].custom_svgs.includes(fname)) {
      manifest[screenName].custom_svgs.push(fname);
    }
  }
}

const failed = [];

async function downloadWithRetry(urls, targetPath, iconLabel) {
  if (fs.existsSync(targetPath) && fs.statSync(targetPath).size > 20) return true;
  for (const url of urls) {
    try {
      const res = await fetch(url);
      if (res.ok) {
        const text = await res.text();
        if (text.includes('<svg')) {
          fs.writeFileSync(targetPath, text, 'utf8');
          return true;
        }
      }
    } catch {
      // try fallback URL
    }
  }
  failed.push({ icon: iconLabel, urls });
  return false;
}

// Download Phosphor SVGs in parallel batches of 10
const phEntries = [...phosphorIcons.keys()].sort();
for (let i = 0; i < phEntries.length; i += 10) {
  const batch = phEntries.slice(i, i + 10);
  await Promise.all(
    batch.map(async (key) => {
      const [weight, name] = key.split(':');
      const dir = path.join(PH_OTHER_DIR, weight);
      fs.mkdirSync(dir, { recursive: true });
      const assetFile = weight === 'regular' ? `${name}.svg` : `${name}-${weight}.svg`;
      const target = path.join(dir, assetFile);
      const urls = [
        `https://cdn.jsdelivr.net/npm/@phosphor-icons/core@2.1.1/assets/${weight}/${assetFile}`,
        `https://unpkg.com/@phosphor-icons/core@2.1.1/assets/${weight}/${assetFile}`,
      ];
      await downloadWithRetry(urls, target, `${weight}/${assetFile}`);
    })
  );
}

// Download Material Symbols SVGs if any
for (const key of [...materialIcons.keys()].sort()) {
  const [style, name, filledFlag] = key.split(':');
  const variant = filledFlag === '1' ? 'fill1' : 'default';
  const resName = `ic_${name}_${style}${filledFlag === '1' ? '_filled' : ''}.svg`;
  const target = path.join(MS_DIR, resName);
  const urls = [
    `https://fonts.gstatic.com/s/i/short-term/release/materialsymbols${style}/${name}/${variant}/24px.svg`,
  ];
  await downloadWithRetry(urls, target, resName);
}

// Build React Phosphor component name list (PascalCase) for @phosphor-icons/react
const uniquePhosphorNames = [...new Set(phEntries.map((k) => k.split(':')[1]))].sort();
const reactComponentNames = uniquePhosphorNames.map((n) =>
  n
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('')
);

const report = {
  total_screens_scanned: htmlFiles.length,
  total_phosphor_icon_variants: phosphorIcons.size,
  total_unique_phosphor_icons: uniquePhosphorNames.length,
  total_material_symbols: materialIcons.size,
  total_custom_svgs: customSvgs.size,
  failed_downloads: failed,
  phosphor_react_imports: reactComponentNames,
  phosphor_by_icon: Object.fromEntries(
    phEntries.map((k) => [k, [...phosphorIcons.get(k)].sort()])
  ),
  by_screen: manifest,
};

fs.writeFileSync(path.join(OUT_DIR, 'icons_manifest.json'), JSON.stringify(report, null, 2), 'utf8');

console.log(`Done! Scanned ${htmlFiles.length} screens.`);
console.log(`- Phosphor Icons: ${phosphorIcons.size} variants (${uniquePhosphorNames.length} unique icons)`);
console.log(`- Material Symbols: ${materialIcons.size}`);
console.log(`- Custom inline SVGs: ${customSvgs.size}`);
if (failed.length > 0) {
  console.log(`WARNING: ${failed.length} icon(s) failed:`, failed.map((f) => f.icon));
}
