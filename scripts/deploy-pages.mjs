import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const distDir = path.join(repoRoot, 'dist');
const tempBranch = 'gh-pages-tmp';
const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';

function run(cmd, args, cwd = repoRoot) {
  execFileSync(cmd, args, { cwd, stdio: 'inherit' });
}

function tryRun(cmd, args, cwd = repoRoot) {
  try {
    execFileSync(cmd, args, { cwd, stdio: 'ignore' });
  } catch {
    // Ignore cleanup errors when a resource was not yet created.
  }
}

run(npmCmd, ['run', 'build'], repoRoot);
fs.writeFileSync(path.join(distDir, '.nojekyll'), '');

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'habagat-pages-'));
tryRun('git', ['branch', '-D', tempBranch], repoRoot);

try {
  run('git', ['worktree', 'add', '--detach', tmpDir], repoRoot);
  run('git', ['checkout', '--orphan', tempBranch], tmpDir);
  run('git', ['rm', '-rf', '.'], tmpDir);
  fs.cpSync(distDir, tmpDir, { recursive: true });
  run('git', ['add', '-A'], tmpDir);
  run('git', ['commit', '-m', 'chore: deploy production build to GitHub Pages'], tmpDir);
  run('git', ['push', '-f', 'origin', 'HEAD:refs/heads/gh-pages'], tmpDir);
  console.log('\nDeployed dist/ to origin/gh-pages.');
} finally {
  tryRun('git', ['worktree', 'remove', '--force', tmpDir], repoRoot);
  tryRun('git', ['branch', '-D', tempBranch], repoRoot);
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
