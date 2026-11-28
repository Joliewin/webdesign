import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const assetsDirectory = fileURLToPath(new URL('../dist/assets/', import.meta.url));
const distributionDirectory = fileURLToPath(new URL('../dist/', import.meta.url));
const files = [
  ...((await readdir(assetsDirectory)).map((file) => `${assetsDirectory}/${file}`)),
  `${distributionDirectory}/index.html`,
];
const scanPattern =
  /(?:service[_-]?role(?:[_-]?key)?|serviceRole(?:Key)?|secret[_-]?key|secretKey|private[_-]?key|privateKey)\s*[:=]\s*["'`][^"'`]+["'`]/i;
const urlSecretPattern =
  /[?&](?:access_token|refresh_token|api[_-]?key|secret)=([^&#\s]+)/i;
const leaks = [];

for (const file of files) {
  const content = await readFile(file, 'utf8');
  if (scanPattern.test(content) || urlSecretPattern.test(content)) {
    leaks.push(file.replace(`${distributionDirectory}/`, ''));
  }
}

if (leaks.length > 0) {
  console.error(`Potential privileged secret exposure in: ${leaks.join(', ')}`);
  process.exitCode = 1;
} else {
  console.log(`Scanned ${files.length} browser assets; no privileged secret patterns found.`);
}
