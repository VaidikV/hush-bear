// Bundles everything in src/ into one self-contained file you can double-click.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const root = new URL('..', import.meta.url).pathname.replace(/%20/g, ' ');
const font = f => readFileSync(`${root}node_modules/@fontsource/averia-serif-libre/files/averia-serif-libre-latin-${f}.woff2`).toString('base64');
const r = await build({
  entryPoints: [root + 'src/main.js'], bundle: true, minify: true, format: 'iife',
  target: 'es2020', write: false, legalComments: 'eof',
});
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
let html = readFileSync(root + 'src/page.html', 'utf8');
html = html.replace('/*FONTS*/', () => ['400-normal', '400-italic', '700-normal'].map(f => {
  const [w, s] = f.split('-');
  return `@font-face{font-family:"Averia Serif Libre";font-weight:${w};font-style:${s};font-display:block;src:url(data:font/woff2;base64,${font(f)}) format("woff2")}`;
}).join('\n')).replace('/*GAME*/', () => js);
writeFileSync(root + 'Hush, Bear.html', html);
mkdirSync(root + 'docs', { recursive: true }); writeFileSync(root + 'docs/index.html', html); // the copy the website serves
console.log('built', (html.length / 1024).toFixed(0) + ' KB');
