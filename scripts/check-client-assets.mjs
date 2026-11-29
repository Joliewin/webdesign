import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hasPrivilegedSecret } from './security-patterns.mjs';

const distributionDirectory = fileURLToPath(new URL('../dist/', import.meta.url));
async function listFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? listFiles(path) : entry.isFile() ? [path] : [];
  }));
  return nested.flat();
}
const files = await listFiles(distributionDirectory);
if (!files.length) throw new Error('No built client files found.');
const knownSecrets = [process.env.SUPABASE_SERVICE_ROLE_KEY, process.env.SUPABASE_SECRET_KEY].filter(Boolean);
const leaks = [];

for (const file of files) {
  const content = await readFile(file, 'utf8');
  if (hasPrivilegedSecret(content, knownSecrets)) {
    leaks.push(relative(distributionDirectory, file));
  }
}

if (leaks.length > 0) {
  console.error(`Potential privileged secret exposure in: ${leaks.join(', ')}`);
  process.exitCode = 1;
} else {
  console.log(`Scanned ${files.length} browser assets; no privileged secret patterns found.`);
}
