import { build } from 'esbuild';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';

// The output runs directly from file://, including its fonts, with no CDN or network requests.
async function bundle() {
  const options = {
    bundle: true,
    write: false,
    minify: true,
    target: 'es2020',
    legalComments: 'inline',
  };
  const [template, js, css, ...licenses] = await Promise.all([
    readFile('index.html', 'utf8'),
    build({ ...options, entryPoints: ['src/main.js'] }),
    build({ ...options, entryPoints: ['src/ui.css'], loader: { '.woff2': 'dataurl' } }),
    ...['@fontsource/barlow-condensed', '@fontsource-variable/space-grotesk'].map((font) =>
      readFile('node_modules/' + font + '/LICENSE', 'utf8'),
    ),
  ]);
  const html = template
    .replace(
      '<link rel="stylesheet" href="./src/ui.css" />',
      () => '<style>' + css.outputFiles[0].text + '</style>',
    )
    .replace(
      '<script type="module" src="./src/main.js"></script>',
      () => '<script>' + js.outputFiles[0].text + '</script>',
    )
    .replace(
      '<!-- LICENSES -->',
      () => '<!-- Embedded font licenses:\n' + licenses.join('\n') + '\n-->',
    );
  if (
    html.includes('./src/') ||
    !html.includes('<style>') ||
    !html.includes('<script>') ||
    !html.includes('Embedded font licenses:')
  ) {
    throw Error('Expected the standalone game to contain inline styles, script, and font notices.');
  }
  return html;
}

const html = await bundle();
await mkdir('dist', { recursive: true });
await writeFile('dist/index.html', html);
console.log('dist/index.html • ' + Math.ceil(Buffer.byteLength(html) / 1024) + ' KiB');
if (process.argv.includes('--serve')) {
  const port = Number(process.env.PORT || 5173);
  createServer(async (req, res) => {
    if (!['/', '/index.html'].includes(req.url.split('?')[0])) {
      res.writeHead(404).end();
      return;
    }
    try {
      const page = await bundle();
      res
        .writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
        .end(page);
    } catch (e) {
      res.writeHead(500).end(e.message);
    }
  }).listen(port, '0.0.0.0', () => console.log('Low Tide on http://localhost:' + port));
}
