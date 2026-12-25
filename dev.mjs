import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isWindows = process.platform === 'win32';

const services = [
  { name: 'backend', cwd: path.join(__dirname, 'backend') },
  { name: 'frontend', cwd: path.join(__dirname, 'frontend') },
];

const children = [];
let shuttingDown = false;

function prefixStream(stream, label, target) {
  let buffer = '';
  stream.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      target.write(`[${label}] ${line}\n`);
    }
  });
  stream.on('end', () => {
    if (buffer) target.write(`[${label}] ${buffer}\n`);
  });
}

function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;

  for (const child of children) {
    if (!child.killed) {
      child.kill('SIGTERM');
    }
  }
  setTimeout(() => process.exit(exitCode), 300);
}

for (const svc of services) {
  const child = spawn(
    isWindows ? 'cmd.exe' : 'npm',
    isWindows ? ['/c', 'npm run dev'] : ['run', 'dev'],
    { cwd: svc.cwd, stdio: ['ignore', 'pipe', 'pipe'] }
  );

  prefixStream(child.stdout, svc.name, process.stdout);
  prefixStream(child.stderr, svc.name, process.stderr);

  child.on('exit', (code) => {
    if (!shuttingDown && code && code !== 0) {
      console.error(`[${svc.name}] exited with code ${code}`);
      shutdown(code);
    }
  });

  children.push(child);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
