import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

// Bun does not reliably install a dependency's platform-specific
// optionalDependencies binary when the package ships many platform variants
// (seen with rolldown, astro's `satteri`, and likely others). This walks
// every installed package's optionalDependencies, and for any native
// binding matching the current platform that is missing on disk, installs
// it explicitly. See: https://github.com/oven-sh/bun/issues (native
// binding optionalDependencies resolution).

function platformSuffixes() {
  const { platform, arch } = process;

  if (platform === 'darwin') return [arch === 'arm64' ? 'darwin-arm64' : 'darwin-x64'];
  if (platform === 'win32') return [arch === 'arm64' ? 'win32-arm64-msvc' : 'win32-x64-msvc'];
  if (platform === 'linux') {
    const musl = existsSync('/lib/ld-musl-x86_64.so.1') || existsSync('/lib/ld-musl-aarch64.so.1');
    const libcs = musl ? ['musl', 'gnu'] : ['gnu', 'musl'];
    return libcs.map((libc) => `linux-${arch === 'arm64' ? 'arm64' : 'x64'}-${libc}`);
  }
  return [];
}

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    return null;
  }
}

function packageDirs(nodeModules) {
  const dirs = [];
  for (const entry of readdirSync(nodeModules, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    if (entry.name.startsWith('@')) {
      const scopeDir = `${nodeModules}/${entry.name}`;
      for (const scoped of readdirSync(scopeDir, { withFileTypes: true })) {
        if (scoped.isDirectory()) dirs.push(`${scopeDir}/${scoped.name}`);
      }
    } else {
      dirs.push(`${nodeModules}/${entry.name}`);
    }
  }
  return dirs;
}

const nodeModules = 'node_modules';
if (!existsSync(nodeModules)) process.exit(0);

const suffixes = platformSuffixes();
if (suffixes.length === 0) {
  console.warn(`fix-native-bindings: unrecognized platform ${process.platform}/${process.arch}, skipping`);
  process.exit(0);
}

const toInstall = new Map(); // name -> version

for (const dir of packageDirs(nodeModules)) {
  const pkg = readJson(`${dir}/package.json`);
  const optional = pkg?.optionalDependencies;
  if (!optional) continue;

  for (const [name, version] of Object.entries(optional)) {
    const matchedSuffix = suffixes.find((suffix) => name.endsWith(`-${suffix}`));
    if (!matchedSuffix) continue;
    if (existsSync(`${nodeModules}/${name}/package.json`)) continue;
    if (!toInstall.has(name)) toInstall.set(name, version);
  }
}

if (toInstall.size === 0) process.exit(0);

const specs = [...toInstall.entries()].map(([name, version]) => `${name}@${version}`);
console.log(`fix-native-bindings: installing missing platform bindings: ${specs.join(', ')}`);

const result = spawnSync('bun', ['add', '--no-save', ...specs], { stdio: 'inherit' });
if (result.status !== 0) {
  console.error('fix-native-bindings: failed to install missing bindings');
  process.exit(result.status ?? 1);
}
