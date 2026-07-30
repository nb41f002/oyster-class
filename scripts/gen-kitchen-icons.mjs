import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const out = path.join(__dirname, '../public/kitchen')
fs.mkdirSync(out, { recursive: true })

function wrap(name, body) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128">
  <defs><filter id="s" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="0" dy="2" stdDeviation="1.2" flood-opacity="0.25"/></filter></defs>
  <g filter="url(#s)">${body}</g>
</svg>`
  fs.writeFileSync(path.join(out, `${name}.svg`), svg)
  console.log('wrote', name)
}

const icons = {
  'ing-oyster': '<ellipse cx="64" cy="72" rx="42" ry="28" fill="#c9b8a0" stroke="#3a2f1d" stroke-width="4"/><ellipse cx="64" cy="68" rx="30" ry="18" fill="#e8dcc8"/><ellipse cx="64" cy="66" rx="16" ry="10" fill="#8fbf8a"/><circle cx="58" cy="64" r="3" fill="#fff" opacity="0.7"/>',
  'ing-shrimp': '<path d="M30 80 C28 50 48 30 70 34 C90 38 100 55 96 72 C92 88 70 96 50 90" fill="#f08a6a" stroke="#3a2f1d" stroke-width="4"/><circle cx="78" cy="42" r="4" fill="#3a2f1d"/><path d="M88 36 Q100 28 108 34" fill="none" stroke="#3a2f1d" stroke-width="3" stroke-linecap="round"/><path d="M50 70 L40 88 M58 74 L50 92 M66 76 L62 94" stroke="#3a2f1d" stroke-width="3" stroke-linecap="round"/>',
  'ing-clam': '<ellipse cx="64" cy="70" rx="38" ry="26" fill="#d8cfc0" stroke="#3a2f1d" stroke-width="4"/><path d="M30 70 Q64 40 98 70" fill="#ebe4d6" stroke="#3a2f1d" stroke-width="3"/><path d="M40 68 Q64 50 88 68" fill="none" stroke="#a89a78" stroke-width="2"/>',
  'ing-bamboo': '<rect x="48" y="24" width="32" height="80" rx="8" fill="#7a9e4e" stroke="#3a2f1d" stroke-width="4"/><path d="M48 48 H80 M48 68 H80 M48 88 H80" stroke="#3a2f1d" stroke-width="3"/><ellipse cx="64" cy="28" rx="14" ry="8" fill="#9ebe6a" stroke="#3a2f1d" stroke-width="3"/><path d="M78 36 Q100 28 104 44" fill="none" stroke="#5d8a3c" stroke-width="4" stroke-linecap="round"/>',
  'ing-mushroom': '<path d="M28 62 Q64 20 100 62 Z" fill="#c96f4a" stroke="#3a2f1d" stroke-width="4"/><ellipse cx="64" cy="62" rx="36" ry="10" fill="#e08a6a" stroke="#3a2f1d" stroke-width="3"/><rect x="52" y="62" width="24" height="36" rx="6" fill="#e8dcb8" stroke="#3a2f1d" stroke-width="3"/><circle cx="48" cy="48" r="4" fill="#f0cd6b" opacity="0.8"/><circle cx="72" cy="42" r="3" fill="#f0cd6b" opacity="0.8"/>',
  'ing-pineapple': '<ellipse cx="64" cy="78" rx="28" ry="34" fill="#e0b24a" stroke="#3a2f1d" stroke-width="4"/><path d="M44 60 L84 96 M44 96 L84 60 M50 50 L78 106 M50 106 L78 50" stroke="#c4922a" stroke-width="2"/><path d="M64 44 L52 22 L64 30 L76 18 L64 44" fill="#6fad45" stroke="#3a2f1d" stroke-width="3"/>',
  'ing-chicken': '<ellipse cx="64" cy="70" rx="34" ry="28" fill="#e8a060" stroke="#3a2f1d" stroke-width="4"/><path d="M40 58 Q64 40 88 58" fill="#f0c090" stroke="#3a2f1d" stroke-width="3"/><path d="M50 88 L46 108 M64 92 L64 112 M78 88 L82 108" stroke="#3a2f1d" stroke-width="4" stroke-linecap="round"/>',
  'ing-tangyuan': '<circle cx="48" cy="72" r="18" fill="#f5e6c8" stroke="#3a2f1d" stroke-width="4"/><circle cx="80" cy="68" r="16" fill="#f0d8b0" stroke="#3a2f1d" stroke-width="4"/><circle cx="64" cy="88" r="14" fill="#e8c898" stroke="#3a2f1d" stroke-width="3"/>',
  'ing-peanut': '<ellipse cx="50" cy="64" rx="16" ry="28" fill="#e0b27a" stroke="#3a2f1d" stroke-width="4" transform="rotate(-20 50 64)"/><ellipse cx="78" cy="70" rx="14" ry="24" fill="#d4a060" stroke="#3a2f1d" stroke-width="4" transform="rotate(15 78 70)"/>',
  'ing-sugar': '<path d="M40 40 H88 L96 100 H32 Z" fill="#f4f7fb" stroke="#3a2f1d" stroke-width="4"/><ellipse cx="64" cy="40" rx="24" ry="10" fill="#ffffff" stroke="#3a2f1d" stroke-width="3"/>',
  'dish-pineapple-shrimp': '<ellipse cx="64" cy="96" rx="44" ry="12" fill="#e8dcb8" stroke="#3a2f1d" stroke-width="3"/><circle cx="48" cy="70" r="18" fill="#f08a6a" stroke="#3a2f1d" stroke-width="3"/><circle cx="72" cy="66" r="16" fill="#e07050" stroke="#3a2f1d" stroke-width="3"/><circle cx="62" cy="82" r="12" fill="#f5a070" stroke="#3a2f1d" stroke-width="2"/>',
  'dish-oyster-ricecake': '<ellipse cx="64" cy="98" rx="46" ry="12" fill="#d8cfc0" stroke="#3a2f1d" stroke-width="3"/><ellipse cx="64" cy="72" rx="40" ry="28" fill="#f0e6c8" stroke="#3a2f1d" stroke-width="4"/><ellipse cx="50" cy="68" rx="10" ry="7" fill="#8fbf8a" stroke="#3a2f1d" stroke-width="2"/><ellipse cx="74" cy="74" rx="9" ry="6" fill="#8fbf8a" stroke="#3a2f1d" stroke-width="2"/>',
  'dish-clam-soup': '<ellipse cx="64" cy="100" rx="40" ry="10" fill="#c9b8a0" stroke="#3a2f1d" stroke-width="3"/><path d="M28 70 Q28 40 64 36 Q100 40 100 70 L96 88 Q64 100 32 88 Z" fill="#e8c070" stroke="#3a2f1d" stroke-width="4"/><ellipse cx="48" cy="68" rx="10" ry="6" fill="#d8cfc0" stroke="#3a2f1d" stroke-width="2"/><circle cx="64" cy="74" r="6" fill="#e8a060" stroke="#3a2f1d" stroke-width="2"/>',
  'dish-fried-tangyuan': '<ellipse cx="64" cy="100" rx="42" ry="10" fill="#e8dcb8" stroke="#3a2f1d" stroke-width="3"/><circle cx="44" cy="72" r="16" fill="#e0a050" stroke="#3a2f1d" stroke-width="3"/><circle cx="68" cy="66" r="18" fill="#e8b060" stroke="#3a2f1d" stroke-width="3"/><circle cx="84" cy="78" r="14" fill="#d49848" stroke="#3a2f1d" stroke-width="3"/>',
  'ui-pot': '<ellipse cx="64" cy="88" rx="46" ry="14" fill="#4a3d28" stroke="#3a2f1d" stroke-width="3"/><path d="M24 70 Q24 40 64 36 Q104 40 104 70 L98 90 Q64 102 30 90 Z" fill="#5a5040" stroke="#3a2f1d" stroke-width="4"/><ellipse cx="64" cy="58" rx="30" ry="10" fill="#2a2115" stroke="#3a2f1d" stroke-width="2"/>',
  'ui-plate': '<ellipse cx="64" cy="72" rx="50" ry="28" fill="#f4f0e4" stroke="#3a2f1d" stroke-width="4"/><ellipse cx="64" cy="72" rx="34" ry="16" fill="#ebe4d0" stroke="#c9b98a" stroke-width="2"/>',
}

for (const [k, v] of Object.entries(icons)) wrap(k, v)
console.log('files', fs.readdirSync(out).length)
