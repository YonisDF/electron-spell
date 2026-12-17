/**
 * Génère les icônes et écrans de démarrage Android à partir de resources/icon.png
 * (le grimoire de l'application de bureau, sur fond transparent).
 *
 * Usage : npm run android:assets
 */
import sharp from 'sharp'
import { mkdirSync, writeFileSync } from 'fs'
import { dirname, join, resolve } from 'path'
import { fileURLToPath } from 'url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const source = join(root, 'resources', 'icon.png')
const res = join(root, 'android', 'app', 'src', 'main', 'res')

// Couleurs de l'app (barre d'onglets / fond sombre, et brun du parchemin).
const SPLASH_BG = '#15110c'
const GRADIENT_CENTER = '#7a5428'
const GRADIENT_EDGE = '#4a3015'

// Le point opaque le plus éloigné du centre est à 527 px sur une image de 1024 px.
// Une icône adaptative garantit un cercle visible de 66 dp sur 108 dp : on y fait tenir le livre.
const BOOK_RADIUS_RATIO = 527 / 1024
const ADAPTIVE_SAFE_RADIUS_DP = 33
const ADAPTIVE_CANVAS_DP = 108

const densities = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 }

function gradientSvg(size, shape) {
  const r = size / 2
  const clip =
    shape === 'circle'
      ? `<circle cx="${r}" cy="${r}" r="${r}" fill="url(#g)"/>`
      : `<rect width="${size}" height="${size}" rx="${size * 0.18}" fill="url(#g)"/>`
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
    <defs><radialGradient id="g" cx="50%" cy="45%" r="65%">
      <stop offset="0%" stop-color="${GRADIENT_CENTER}"/>
      <stop offset="100%" stop-color="${GRADIENT_EDGE}"/>
    </radialGradient></defs>${clip}</svg>`)
}

async function book(size) {
  return sharp(source).resize(Math.round(size), Math.round(size)).png().toBuffer()
}

async function centered(canvasW, canvasH, layerSize, background) {
  const layer = await book(layerSize)
  const left = Math.round((canvasW - Math.round(layerSize)) / 2)
  const top = Math.round((canvasH - Math.round(layerSize)) / 2)
  const base = background
    ? sharp(background)
    : sharp({
        create: { width: canvasW, height: canvasH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } }
      })
  return base.composite([{ input: layer, left, top }]).png()
}

function write(path, buffer) {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, buffer)
}

for (const [name, scale] of Object.entries(densities)) {
  const dir = join(res, `mipmap-${name}`)

  // Icône adaptative (Android 8+) : premier plan transparent, fond défini en XML.
  const fg = ADAPTIVE_CANVAS_DP * scale
  const fgBook = (ADAPTIVE_SAFE_RADIUS_DP / BOOK_RADIUS_RATIO) * scale
  write(join(dir, 'ic_launcher_foreground.png'), await (await centered(fg, fg, fgBook)).toBuffer())

  // Icônes « legacy » (carrée arrondie et ronde), utilisées par certains lanceurs.
  const legacy = 48 * scale
  const legacyBook = legacy * 0.82
  write(
    join(dir, 'ic_launcher.png'),
    await (await centered(legacy, legacy, legacyBook, gradientSvg(legacy, 'square'))).toBuffer()
  )
  write(
    join(dir, 'ic_launcher_round.png'),
    await (await centered(legacy, legacy, legacy * 0.78, gradientSvg(legacy, 'circle'))).toBuffer()
  )
}

// Écrans de démarrage (Android < 12) : grimoire centré sur le fond sombre de l'app.
const splashes = {
  drawable: [480, 320],
  'drawable-land-mdpi': [480, 320],
  'drawable-land-hdpi': [800, 480],
  'drawable-land-xhdpi': [1280, 720],
  'drawable-land-xxhdpi': [1600, 960],
  'drawable-land-xxxhdpi': [1920, 1280],
  'drawable-port-mdpi': [320, 480],
  'drawable-port-hdpi': [480, 800],
  'drawable-port-xhdpi': [720, 1280],
  'drawable-port-xxhdpi': [960, 1600],
  'drawable-port-xxxhdpi': [1280, 1920]
}
for (const [dir, [w, h]] of Object.entries(splashes)) {
  const bg = await sharp({ create: { width: w, height: h, channels: 4, background: SPLASH_BG } })
    .png()
    .toBuffer()
  const out = await (await centered(w, h, Math.min(w, h) * 0.45, bg)).flatten({ background: SPLASH_BG })
  write(join(res, dir, 'splash.png'), await out.toBuffer())
}

// Fond de l'icône adaptative : dégradé brun, comme les icônes legacy.
write(
  join(res, 'drawable', 'ic_launcher_background.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <gradient
        android:type="radial"
        android:centerX="0.5"
        android:centerY="0.45"
        android:gradientRadius="76dp"
        android:startColor="${GRADIENT_CENTER}"
        android:endColor="${GRADIENT_EDGE}" />
</shape>
`
)

for (const file of ['ic_launcher.xml', 'ic_launcher_round.xml']) {
  write(
    join(res, 'mipmap-anydpi-v26', file),
    `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@drawable/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
`
  )
}

console.log('Icônes et écrans de démarrage Android générés depuis resources/icon.png')
