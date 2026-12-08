const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT_FILE = path.join(ROOT, 'Awesome-Framework-Gallery-Share.html');

function safeInlineScript(code) {
  return code.replace(/<\/script/gi, '<\\/script');
}

function main() {
  console.log('[1/3] Reading index.html, styles.css, data.js, app.js...');
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'styles.css'), 'utf8');
  const dataJs = fs.readFileSync(path.join(ROOT, 'data.js'), 'utf8');
  const appJs = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');

  console.log('[2/3] Bundling into standalone single-file HTML...');
  let out = html.replace(
    /<link\s+rel="stylesheet"\s+href="styles\.css"\s*\/?>/i,
    () => `<style>\n${css}\n  </style>`
  );

  out = out.replace(
    /<script\s+src="data\.js"><\/script>\s*<script\s+src="app\.js"><\/script>/i,
    () => [
      '<script>window.GALLERY_SHARE_MODE = true;</script>',
      `<script>\n${safeInlineScript(dataJs)}\n  </script>`,
      `<script>\n${safeInlineScript(appJs)}\n  </script>`,
    ].join('\n  ')
  );

  if (out.includes('href="styles.css"') || out.includes('src="data.js"') || out.includes('src="app.js"')) {
    throw new Error('Failed to inline one or more assets!');
  }

  console.log('[3/3] Writing Awesome-Framework-Gallery-Share.html...');
  fs.writeFileSync(OUT_FILE, out, 'utf8');
  const kb = (fs.statSync(OUT_FILE).size / 1024).toFixed(1);
  console.log(`Done! Generated ${OUT_FILE} (${kb} KB)`);
}

main();
