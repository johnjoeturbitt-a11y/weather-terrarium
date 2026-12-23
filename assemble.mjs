// Joins src/ into one readable index.html. No bundler and no minifying: edit src/, then run `node assemble.mjs`.
import { readFileSync as r, writeFileSync, readdirSync } from 'node:fs';
const d = new URL('./src/', import.meta.url), js = readdirSync(d).filter(f => f.endsWith('.js')).sort().map(f => `// ══════ ${f} ══════\n` + r(new URL(f, d), 'utf8')).join('\n');
writeFileSync(new URL('./index.html', import.meta.url), `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Weather Terrarium</title>
<meta name="claude:search" content="A cosy 3D game: a glass jar terrarium whose weather, daylight and temperature follow the real local forecast for a place the player types in. The player plants, bottles weather through eight small rituals, mixes bottles into rarer skies, and meets forty creatures for a journal. A soft, painterly miniature landscape under a glass cloche, on a gardener's table with books, tea and a rack of the bottles collected so far, and a windmill beyond that turns with the wind. Also known as an idle or virtual pet garden, weather game, pocket ecosystem.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<link rel="icon" type="image/png" sizes="192x192" href="icon-192.png">
<link rel="icon" type="image/png" sizes="48x48" href="icon-48.png">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Averia+Sans+Libre:wght@400;700&family=Averia+Serif+Libre:wght@400;700&display=swap">
<style>
${r(new URL('style.css', d), 'utf8')}</style>
</head>
<body>
${r(new URL('page.html', d), 'utf8')}
<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.min.js"}}</script>
<script type="module">
${js}</script>
</body>
</html>
`);
