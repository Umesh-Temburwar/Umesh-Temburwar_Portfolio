import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const MODELS_DIR = path.resolve(process.cwd(), 'public', 'models');
const OUT_DIR = path.join(MODELS_DIR, 'optimized');

const TARGETS = [
  { name: 'iphone', maxBytesDesktop: 2.5 * 1024 * 1024, maxBytesMobile: 2.5 * 1024 * 1024 },
  { name: 'macbook', maxBytesDesktop: 4 * 1024 * 1024, maxBytesMobile: 2.5 * 1024 * 1024 },
];

function findSourceGlb(baseName) {
  if (!fs.existsSync(MODELS_DIR)) return null;
  const files = fs.readdirSync(MODELS_DIR).filter((f) => f.toLowerCase().endsWith('.glb'));
  return files.find((f) => f.toLowerCase().includes(baseName)) || null;
}

function runGltfTransform(args) {
  const npxCmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  return execFileSync(npxCmd, ['--yes', '@gltf-transform/cli', ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

function main() {
  if (!fs.existsSync(MODELS_DIR)) {
    console.error(`[optimize-models] Missing directory: ${MODELS_DIR}`);
    process.exitCode = 1;
    return;
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });

  for (const target of TARGETS) {
    const file = findSourceGlb(target.name);
    if (!file) {
      console.warn(`[optimize-models] Missing source GLB matching "*${target.name}*.glb" in ${MODELS_DIR}`);
      continue;
    }

    const inputPath = path.join(MODELS_DIR, file);
    const desktopOut = path.join(OUT_DIR, `${target.name}.glb`);
    const mobileOut = path.join(OUT_DIR, `${target.name}-mobile.glb`);

    console.log(`\n--- Inspecting ${file} ---`);
    try {
      const inspectOut = runGltfTransform(['inspect', inputPath]);
      console.log(inspectOut);
    } catch (err) {
      console.warn(`[optimize-models] Inspect failed for ${file}:`, err.message);
    }

    console.log(`Optimizing desktop variant -> ${desktopOut}`);
    runGltfTransform([
      'optimize',
      inputPath,
      desktopOut,
      '--compress',
      'meshopt',
      '--texture-compress',
      'webp',
      '--texture-size',
      '2048',
    ]);

    console.log(`Optimizing mobile variant -> ${mobileOut}`);
    runGltfTransform([
      'optimize',
      inputPath,
      mobileOut,
      '--compress',
      'meshopt',
      '--texture-compress',
      'webp',
      '--texture-size',
      '1024',
    ]);

    const dSize = fs.statSync(desktopOut).size;
    const mSize = fs.statSync(mobileOut).size;
    console.log(
      `[optimize-models] ${target.name}: desktop=${(dSize / 1024 / 1024).toFixed(2)} MB, mobile=${(
        mSize /
        1024 /
        1024
      ).toFixed(2)} MB`
    );
  }
}

main();
