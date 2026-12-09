// Generates src/dark.css: dark-theme overrides for every hard-coded colour class used in src/components/medigo.
// Run after adding new colours:  node scripts/gen-dark.mjs
// Light mode is untouched: every rule is scoped to html.dark.
import fs from 'node:fs'
import path from 'node:path'

const dir = 'src/components/medigo'
const files = fs.readdirSync(dir).filter((f) => /\.(tsx|jsx)$/.test(f))
const src = files.map((f) => ({ f, lines: fs.readFileSync(path.join(dir, f), 'utf8').split('\n') }))

const hex2rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const rgb2hex = (r, g, b) => '#' + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')
function rgb2hsl(r, g, b) {
  r /= 255; g /= 255; b /= 255
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2
  if (mx === mn) return [0, 0, l]
  const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn)
  const h = mx === r ? ((g - b) / d + (g < b ? 6 : 0)) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [h * 60, s, l]
}
function hsl2hex(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x]
  return rgb2hex((r + m) * 255, (g + m) * 255, (b + m) * 255)
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

// Surfaces (bg-*, gradients): hand-tiered because light mode uses "white card on tinted page".
function mapBg(hex) {
  const [h, s, l] = rgb2hsl(...hex2rgb(hex))
  if (l >= 0.935 && s < 0.45 && h > 20 && h < 60 || l >= 0.97) {
    if (l >= 0.99) return '#181613'            // white-ish cards
    if (l >= 0.975) return '#14120f'           // page / header (#fbfaf7, #fdfcf9)
    if (l >= 0.94) return '#0f0e0c'            // page (#f5f2ec, #f6f3ee, #f8f5ef)
  }
  if (l >= 0.84) {
    if (h < 25 || h > 330) return l >= 0.94 ? '#2b1e19' : '#2a1d18'   // warm red tints (warnings)
    if (s > 0.4) return '#2a2418'                                       // gold tints
    return l > 0.9 ? '#201e1a' : '#252219'                              // neutral raised / hover surfaces
  }
  if (l >= 0.6) return hsl2hex(h, s * 0.5, 0.2)                          // soft tints
  if (l < 0.3) return hsl2hex(h, s, clamp(l * 0.75 + 0.1, 0, 1))        // dark feature panels: lift off the page
  return hex                                                             // mid-tone accents (gold buttons, status): keep
}
const keptBg = (hex) => mapBg(hex).toLowerCase() === hex.toLowerCase()
function mapText(hex) {
  const [h, s, l] = rgb2hsl(...hex2rgb(hex))
  if (l >= 0.62) return hex                                              // already light (used on dark panels)
  return hsl2hex(h, Math.min(s, 0.65), clamp(0.92 - l * 0.62, 0.6, 0.9))
}
function mapBorder(hex) {
  const [h, s, l] = rgb2hsl(...hex2rgb(hex))
  if (l >= 0.84) return hsl2hex(h, s * 0.4, clamp(0.14 + (0.92 - l) * 1.1, 0.12, 0.26))
  if (l >= 0.6) return hsl2hex(h, s * 0.7, 0.22 + (0.84 - l) * 0.7)
  return hex
}
const mapFor = { bg: mapBg, from: mapBg, via: mapBg, to: mapBg, text: mapText, border: mapBorder, divide: mapBorder, ring: (x) => hsl2hex(rgb2hsl(...hex2rgb(x))[0], 0.4, 0.3), placeholder: mapText, accent: (x) => x }

const esc = (c) => c.replace(/[^a-zA-Z0-9_-]/g, (m) => '\\' + m)
const TOKEN = /((?:[a-z-]+:)*)(bg|text|border|from|via|to|ring|divide|placeholder)-(?:\[(#[0-9a-fA-F]{6})\]|(white))(?:\/(\d+|\[[0-9.]+\]))?(?![\w-])/g
const PSEUDO = { hover: ':hover', focus: ':focus', 'focus-within': ':focus-within', disabled: ':disabled', active: ':active' }

const rules = new Map()      // class -> css
const lineTokens = []        // per-line [{cls, prop, hex}] for pair exceptions
for (const { lines } of src) {
  for (const line of lines) {
    const toks = []
    for (const m of line.matchAll(TOKEN)) {
      const [cls, variants, prop, hex, white, alpha] = m
      if (/(^|:)(sm|md|lg|xl|group-hover|dark):/.test(variants) && !/placeholder/.test(variants)) {
        // responsive and group variants only matter for colours that we keep unchanged
      }
      const base = (hex || '#ffffff').toLowerCase()
      const a = alpha ? (alpha.startsWith('[') ? parseFloat(alpha.slice(1, -1)) : parseInt(alpha, 10) / 100) : 1
      toks.push({ cls, prop, hex: base, variants, a, white: !!white })
      if (rules.has(cls)) continue
      if (white && (prop === 'text' || prop === 'border') ) continue                 // white text/borders sit on dark panels: keep
      if (white && prop === 'bg' && a < 0.9) continue                                // translucent white overlays on dark panels: keep
      if (prop === 'text' && variants.includes('group-hover')) continue
      const nv = (white && prop === 'bg') ? (a >= 0.9 ? '#181613' : null) : mapFor[prop](base)
      if (!nv || nv.toLowerCase() === base && !white) continue
      const vs = variants.split(':').filter(Boolean)
      if (vs.some((v) => ['sm', 'md', 'lg', 'xl'].includes(v))) continue
      let pseudo = ''
      for (const v of vs) { if (PSEUDO[v]) pseudo += PSEUDO[v]; else if (v === 'placeholder') pseudo += '::placeholder'; else if (v === 'group-hover') pseudo = null }
      if (pseudo === null) continue
      const [r, g, b] = hex2rgb(nv)
      const col = (white && prop === 'bg' && a < 1) ? `rgb(${r} ${g} ${b} / ${Math.min(a, 0.94)})` : (a < 1 ? `rgb(${r} ${g} ${b} / ${a})` : nv)
      let decl
      if (prop === 'bg') decl = `background-color:${col}`
      else if (prop === 'text' || prop === 'placeholder') decl = `color:${col}`
      else if (prop === 'border') decl = `border-color:${col}`
      else if (prop === 'divide') decl = `border-color:${col}`
      else if (prop === 'ring') decl = `--tw-ring-color:${col}`
      else if (prop === 'from') { const [rr, gg, bb] = [r, g, b]; decl = `--tw-gradient-from:${col} var(--tw-gradient-from-position);--tw-gradient-to:rgb(${rr} ${gg} ${bb} / 0) var(--tw-gradient-to-position);--tw-gradient-stops:var(--tw-gradient-from),var(--tw-gradient-to)` }
      else if (prop === 'via') decl = `--tw-gradient-stops:var(--tw-gradient-from),${col} var(--tw-gradient-via-position),var(--tw-gradient-to)`
      else if (prop === 'to') decl = `--tw-gradient-to:${col} var(--tw-gradient-to-position)`
      const sel = prop === 'divide' ? `html.dark .${esc(cls)}>:not([hidden])~:not([hidden])` : `html.dark .${esc(cls)}${pseudo}`
      rules.set(cls, `${sel}{${decl}}`)
    }
    if (toks.length) lineTokens.push(toks)
  }
}

// Dark text that sits on a kept (accent) background in the same element must stay dark.
const pairs = new Set()
for (const toks of lineTokens) {
  const keepBgs = toks.filter((t) => t.prop === 'bg' && !t.white && !/:/.test(t.variants) && keptBg(t.hex) && rgb2hsl(...hex2rgb(t.hex))[2] > 0.3)
  const darkTexts = toks.filter((t) => t.prop === 'text' && !t.white && !t.variants && rgb2hsl(...hex2rgb(t.hex))[2] < 0.62 && mapText(t.hex) !== t.hex)
  for (const b of keepBgs) for (const t of darkTexts) pairs.add(`html.dark .${esc(b.cls)}.${esc(t.cls)}{color:${t.hex}}`)
}

const shadows = [...new Set(src.flatMap((s) => s.lines.flatMap((l) => [...l.matchAll(/shadow-\[[^\]\s]*rgba\([^\]\s]*\]/g)].map((m) => m[0]))))]
const shadowRules = shadows.map((c) => {
  const body = c.slice(8, -1).replace(/_/g, ' ')
  const out = body.replace(/rgba\([^)]*\)/, 'rgba(0,0,0,0.5)')
  return `html.dark .${esc(c)}{box-shadow:${out}}`
})

const base = `/* GENERATED by scripts/gen-dark.mjs. Do not edit by hand. Dark theme: every rule is scoped to html.dark, light mode is untouched. */
.logo-dark{display:none}
html.dark .logo-light{display:none}
html.dark .logo-dark{display:block}
html.dark{color-scheme:dark}
html.dark body{background:#0f0e0c;color:#efe9dd}
html.dark input,html.dark textarea,html.dark select{color:#efe9dd}
html.dark ::placeholder{color:#8a8478;opacity:1}
html.dark ::selection{background:#5a4721;color:#fff}
html.dark .qr-wrap{background:#fff!important;border-color:#fff!important}
html.dark option{background:#181613;color:#efe9dd}
`
const out = base + [...rules.values()].sort().join('\n') + '\n/* accent backgrounds keep their dark text */\n' + [...pairs].sort().join('\n') + '\n/* shadows */\n' + shadowRules.join('\n') + '\n'
fs.writeFileSync('src/dark.css', out)
console.log('rules', rules.size, 'pair exceptions', pairs.size, 'shadows', shadowRules.length, 'bytes', out.length)
