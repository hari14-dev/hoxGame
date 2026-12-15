import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const outDir = path.join(root, 'dist', 'portal');

const args = process.argv.slice(2);
let wsUrl = '';
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--ws' && args[i + 1]) wsUrl = args[++i].trim();
  else if (args[i].startsWith('--ws=')) wsUrl = args[i].slice(5).trim();
}

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
if (wsUrl) {
  html = html.replace(
    /<meta name="mba-ws" content="[^"]*">/,
    `<meta name="mba-ws" content="${wsUrl.replace(/"/g, '&quot;')}">`,
  );
}

// Verify portal build has no absolute /public/ paths or unbundled Three.js CDN URLs
const badThree = /https:\/\/cdn\.jsdelivr\.net\/npm\/three/i.test(html);
const badSlash = /import\(['"]\/public\//.test(html);
if (badThree || badSlash) {
  throw new Error(`Portal bundle check failed (badThree=${badThree}, badSlash=${badSlash})`);
}

fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
fs.cpSync(path.join(root, 'public'), path.join(outDir, 'public'), { recursive: true });

const zipPath = path.join(root, 'dist', 'mini-battle-arena-portal.zip');
fs.rmSync(zipPath, { force: true });
try {
  if (process.platform === 'win32') {
    execFileSync(
      'powershell',
      ['-NoProfile', '-Command', `Compress-Archive -Path '${outDir}\\*' -DestinationPath '${zipPath}' -Force`],
      { stdio: 'inherit' },
    );
  } else {
    execFileSync('zip', ['-rq', zipPath, '.'], { cwd: outDir, stdio: 'inherit' });
  }
  console.log(`Portal package ready:\n  Folder: ${outDir}\n  ZIP:    ${zipPath}`);
} catch {
  console.log(`Portal folder ready (zip skipped):\n  Folder: ${outDir}`);
}
if (!wsUrl) {
  console.log('Tip: pass --ws wss://your-server.onrender.com/ws to bake your live multiplayer URL into the portal ZIP.');
}
