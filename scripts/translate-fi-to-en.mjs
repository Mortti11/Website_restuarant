/**
 * translate-fi-to-en.mjs
 *
 * Reads src/i18n/fi.json and writes a fully-translated src/i18n/en.json
 * by calling the DeepL API server-side.
 *
 * SECURITY NOTE:
 *   Vite exposes every env var prefixed with VITE_* to the browser bundle.
 *   The DeepL auth key must therefore NOT be named VITE_DEEPL_AUTH_KEY.
 *   Use DEEPL_AUTH_KEY (no VITE_ prefix) so it is only available here,
 *   in this Node.js script, and never reaches the client.
 *
 * Usage:
 *   DEEPL_AUTH_KEY=your_key npm run translate
 *   (or set the var in a .env file that is git-ignored — see README)
 */

import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '..')

// ── Guard: key must be present ───────────────────────────────────────────────
const AUTH_KEY = process.env.DEEPL_AUTH_KEY
if (!AUTH_KEY) {
  console.warn(
    '[translate] ⚠  DEEPL_AUTH_KEY is not set — skipping translation.\n' +
      '            Existing src/i18n/en.json will be used unchanged.\n' +
      '            See README for setup instructions.'
  )
  // Exit 0 so pre-hooks (predev / prebuild) don't block dev or build.
  process.exit(0)
}

// ── Helpers ──────────────────────────────────────────────────────────────────

/** POST a batch of texts to DeepL and return translated strings. */
async function deeplTranslate(texts) {
  const body = new URLSearchParams()
  body.append('target_lang', 'EN')
  body.append('source_lang', 'FI')
  body.append('preserve_formatting', '1')
  texts.forEach((t) => body.append('text', t))

  const res = await fetch('https://api-free.deepl.com/v2/translate', {
    method: 'POST',
    headers: {
      // Key travels only in the Authorization header — never in a query param
      Authorization: `DeepL-Auth-Key ${AUTH_KEY}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`DeepL API error ${res.status}: ${text}`)
  }

  const data = await res.json()
  return data.translations.map((t) => t.text)
}

/**
 * Recursively walk the JSON tree, collect every string leaf with its path,
 * then translate all strings in one batched request and rebuild the tree.
 */
function collectStrings(node, path = []) {
  const entries = []
  if (typeof node === 'string') {
    entries.push({ path, value: node })
  } else if (Array.isArray(node)) {
    node.forEach((item, i) => entries.push(...collectStrings(item, [...path, i])))
  } else if (node && typeof node === 'object') {
    Object.keys(node).forEach((k) =>
      entries.push(...collectStrings(node[k], [...path, k]))
    )
  }
  return entries
}

function setPath(obj, pathArr, value) {
  let cur = obj
  for (let i = 0; i < pathArr.length - 1; i++) {
    const key = pathArr[i]
    if (cur[key] === undefined) {
      cur[key] = typeof pathArr[i + 1] === 'number' ? [] : {}
    }
    cur = cur[key]
  }
  cur[pathArr[pathArr.length - 1]] = value
}

function deepCloneStructure(node) {
  if (Array.isArray(node)) return node.map(deepCloneStructure)
  if (node && typeof node === 'object') {
    return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, deepCloneStructure(v)]))
  }
  return node
}

// ── Main ─────────────────────────────────────────────────────────────────────
;(async () => {
  const fiPath = resolve(ROOT, 'src/i18n/fi.json')
  const enPath = resolve(ROOT, 'src/i18n/en.json')

  const fi = JSON.parse(readFileSync(fiPath, 'utf8'))
  const entries = collectStrings(fi)

  console.log(`[translate] Translating ${entries.length} strings via DeepL…`)

  const BATCH = 50 // DeepL allows up to 50 texts per request on the free tier
  const translated = []
  for (let i = 0; i < entries.length; i += BATCH) {
    const slice = entries.slice(i, i + BATCH)
    const results = await deeplTranslate(slice.map((e) => e.value))
    translated.push(...results)
  }

  const en = deepCloneStructure(fi)
  entries.forEach((entry, i) => setPath(en, entry.path, translated[i]))

  writeFileSync(enPath, JSON.stringify(en, null, 2) + '\n', 'utf8')
  console.log('[translate] ✔ Wrote src/i18n/en.json')
})()
