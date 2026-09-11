import { execFile, execFileSync } from 'node:child_process';
import { promisify } from 'node:util';
import { isProcessAlive } from './processAlive';
import { ProcessNode, ProcessTree } from './processTree';

const execFileAsync = promisify(execFile);

export class PsProcessTree implements ProcessTree {
  async nodes(): Promise<ProcessNode[]> {
    const output = await runAsync('ps', ['-axo', 'pid=,ppid=']);
    return parsePidTable(output);
  }

  argvOf(pid: number): string[] {
    return run('ps', ['-o', 'args=', '-p', String(pid)])
      .trim()
      .split(/\s+/)
      .filter((token) => token.length > 0);
  }

  cwdOf(pid: number): string | undefined {
    const nameLine = run('lsof', ['-a', '-d', 'cwd', '-p', String(pid), '-Fn'])
      .split('\n')
      .find((line) => line.startsWith('n'));
    return nameLine?.slice(1);
  }

  isAlive(pid: number): boolean {
    return isProcessAlive(pid);
  }
}

export function parsePidTable(output: string): ProcessNode[] {
  return output
    .split('\n')
    .map((line) => line.trim().split(/\s+/).map(Number))
    .filter((fields): fields is [number, number] => fields.length === 2 && fields.every(Number.isInteger))
    .map(([pid, ppid]) => ({ pid, ppid }));
}

async function runAsync(command: string, args: string[]): Promise<string> {
  try {
    const { stdout } = await execFileAsync(command, args, { encoding: 'utf8' });
    return stdout;
  } catch {
    return '';
  }
}

function run(command: string, args: string[]): string {
  try {
    return execFileSync(command, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch {
    return '';
  }
}
