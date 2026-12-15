import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
function packageRoot(name) {
  let current = dirname(require.resolve(name));
  while (!existsSync(join(current, 'package.json'))) {
    const parent = dirname(current);
    if (parent === current) throw new Error('Could not locate package root: ' + name);
    current = parent;
  }
  return current;
}
function findFile(root, filename) {
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    const path = join(root, entry.name);
    if (entry.isFile() && entry.name === filename) return path;
    if (entry.isDirectory()) {
      const found = findFile(path, filename);
      if (found) return found;
    }
  }
  return null;
}
const root = resolve('.');
const output = join(root, 'public', 'tesseract');
const coreOutput = join(output, 'core');
const langOutput = join(output, 'lang');
mkdirSync(coreOutput, { recursive: true });
mkdirSync(langOutput, { recursive: true });
const tesseractRoot = packageRoot('tesseract.js');
const coreRoot = packageRoot('tesseract.js-core');
const languages = ['eng', 'deu', 'fra', 'spa', 'swa'];
const worker = join(tesseractRoot, 'dist', 'worker.min.js');
if (!existsSync(worker)) throw new Error('Tesseract worker asset is missing');
copyFileSync(worker, join(output, 'worker.min.js'));
const coreFiles = readdirSync(coreRoot).filter(name => /^tesseract-core.*\.(?:js|wasm)$/.test(name));
for (const name of coreFiles) copyFileSync(join(coreRoot, name), join(coreOutput, name));
const requiredCore = ['tesseract-core.wasm.js','tesseract-core-simd.wasm.js','tesseract-core-lstm.wasm.js','tesseract-core-simd-lstm.wasm.js'];
for (const name of requiredCore) if (!coreFiles.includes(name) || !existsSync(join(coreRoot, name.replace('.js', '')))) throw new Error('Missing required Tesseract core variant: ' + name);
for (const language of languages) {
  const languageRoot = packageRoot('@tesseract.js-data/' + language);
  const trainedData = findFile(languageRoot, language + '.traineddata.gz');
  if (!trainedData) throw new Error('Bundled traineddata is missing for ' + language);
  copyFileSync(trainedData, join(langOutput, language + '.traineddata.gz'));
}
console.log('Bundled local Tesseract worker, ' + coreFiles.length + ' core assets, and traineddata for: ' + languages.join(', ') + '.');
