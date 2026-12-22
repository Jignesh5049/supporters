/**
 * The mobile spec says no mock data ships in release builds. The prototype's mock layer (a
 * `mock.ts` seeded into `AppContext`) is gone; this fails if a `mock` module comes back
 * or any app file imports one.
 */
const { existsSync, readFileSync, readdirSync, statSync } = require('node:fs');
const { join, relative, sep } = require('node:path');

const root = join(__dirname, '..', '..');

function walk(dir) {
  const files = [];
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === 'dist' || name === 'android' || name === 'ios')
      continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) files.push(...walk(path));
    else if (/\.(ts|tsx|js|jsx)$/.test(name)) files.push(path);
  }
  return files;
}

const isTest = (file) => /\.test\.[jt]sx?$/.test(file) || file.split(sep).includes('__tests__');

const appFiles = [join(root, 'app'), join(root, 'src')]
  .filter(existsSync)
  .flatMap(walk)
  .filter((file) => !isTest(file));

describe('no mock layer', () => {
  it('has no mock module', () => {
    for (const path of ['mock.ts', 'mock.tsx', 'mock.js', 'src/mock.ts', 'src/mock.tsx']) {
      expect(existsSync(join(root, path))).toBe(false);
    }
  });

  it('is never imported by a non-test file', () => {
    const importOfMock =
      /(?:from|import|require\()\s*\(?\s*['"](?:[^'"]*\/)?mock(?:\.[jt]sx?)?['"]/;
    const offenders = appFiles
      .filter((file) => importOfMock.test(readFileSync(file, 'utf8')))
      .map((file) => relative(root, file));
    expect(offenders).toEqual([]);
  });

  it('does not use the old AppContext', () => {
    const offenders = appFiles
      .filter((file) => /context\/AppContext|\buseApp\(/.test(readFileSync(file, 'utf8')))
      .map((file) => relative(root, file));
    expect(offenders).toEqual([]);
  });
});
