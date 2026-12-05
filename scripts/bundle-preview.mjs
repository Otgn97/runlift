import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const css = fs.readFileSync(path.join(root, 'styles/index.css'), 'utf8');

const moduleOrder = [
  'src/lib/running.js',
  'src/lib/analytics.js',
  'src/lib/storage.js',
  'src/modules/exercises.js',
  'src/lib/coach.js',
  'src/app.js'
];

function stripModuleSyntax(code) {
  return code
    .replace(/^\s*import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/^\s*export\s+(?=(const|let|var|function|class)\b)/gm, '');
}

const combinedJs = moduleOrder
  .map((rel) => {
    const content = fs.readFileSync(path.join(root, rel), 'utf8');
    return `/* === ${rel} === */\n${stripModuleSyntax(content)}`;
  })
  .join('\n\n');

const html = `<!DOCTYPE html>
<html lang="es" data-theme="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <meta name="theme-color" content="#0b0d10" />
  <title>RunLift — Running &amp; Fuerza</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet" />
  <style>
${css}
  </style>
</head>
<body>
  <div id="app"></div>
  <script>
(() => {
${combinedJs}
})();
  </script>
</body>
</html>`;

const outPath = process.argv[2] || path.join(root, 'dist/runlift.html');
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, html, 'utf8');
console.log(`Bundled ${outPath} (${(html.length / 1024).toFixed(1)} KB)`);
