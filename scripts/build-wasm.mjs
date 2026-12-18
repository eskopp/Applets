// Builds every applet crate with wasm-pack into src/wasm/<crate>. The output is generated and not versioned.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const cratesDir = join(root, 'crates');
const outputDir = join(root, 'src', 'wasm');

const crates = readdirSync(cratesDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .filter((name) => {
    const manifest = join(cratesDir, name, 'Cargo.toml');
    return existsSync(manifest) && readFileSync(manifest, 'utf8').includes('cdylib');
  })
  .sort();

if (crates.length === 0) throw new Error('No crate with a cdylib target found in crates/');

const profile = process.argv.includes('--dev') ? '--dev' : '--release';

for (const name of crates) {
  const target = join(outputDir, name);
  rmSync(target, { recursive: true, force: true });
  console.log(`wasm-pack: ${name} (${profile.slice(2)})`);
  execFileSync(
    'wasm-pack',
    [
      'build',
      join(cratesDir, name),
      '--target',
      'web',
      profile,
      '--no-pack',
      '--out-dir',
      target,
      '--',
      '--locked',
    ],
    { stdio: 'inherit', cwd: root },
  );
}
