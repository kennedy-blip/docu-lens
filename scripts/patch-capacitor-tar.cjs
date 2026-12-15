// Capacitor 6's template extractor expects tar's old CommonJS default export.
// tar 8 exposes named exports. Adapt that one call without changing extraction behavior.
const fs = require('node:fs');
const path = 'node_modules/@capacitor/cli/dist/util/template.js';
if (fs.existsSync(path)) {
  const contents = fs.readFileSync(path, 'utf8');
  const before = 'await tar_1.default.extract({ file: src, cwd: dir });';
  const after = 'await (tar_1.default || tar_1).extract({ file: src, cwd: dir });';
  if (contents.includes(before)) fs.writeFileSync(path, contents.replace(before, after));
  else if (!contents.includes(after)) throw new Error('Unknown Capacitor template extractor; review tar compatibility before building Android.');
}
