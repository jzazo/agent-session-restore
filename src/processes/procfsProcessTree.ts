import * as fs from 'node:fs';
import { isProcessAlive } from './processAlive';
import { ProcessNode, ProcessTree } from './processTree';

const PID_DIRECTORY = /^\d+$/;

export class ProcfsProcessTree implements ProcessTree {
  async nodes(): Promise<ProcessNode[]> {
    const entries = await fs.promises.readdir('/proc');
    const pids = entries.filter((entry) => PID_DIRECTORY.test(entry)).map(Number);
    const nodes = await Promise.all(pids.map(readNode));
    return nodes.filter((node): node is ProcessNode => node !== undefined);
  }

  argvOf(pid: number): string[] {
    const cmdline = readText(`/proc/${pid}/cmdline`);
    return cmdline === undefined ? [] : cmdline.split('\0').filter((token) => token.length > 0);
  }

  cwdOf(pid: number): string | undefined {
    try {
      return fs.readlinkSync(`/proc/${pid}/cwd`);
    } catch {
      return undefined;
    }
  }

  isAlive(pid: number): boolean {
    return isProcessAlive(pid);
  }
}

async function readNode(pid: number): Promise<ProcessNode | undefined> {
  try {
    const ppid = parentPidFromStat(await fs.promises.readFile(`/proc/${pid}/stat`, 'utf8'));
    return ppid === undefined ? undefined : { pid, ppid };
  } catch {
    return undefined;
  }
}

export function parentPidFromStat(stat: string): number | undefined {
  const afterCommand = stat.slice(stat.lastIndexOf(')') + 1).trim().split(/\s+/);
  const ppid = Number(afterCommand[1]);
  return Number.isInteger(ppid) && ppid >= 0 ? ppid : undefined;
}

function readText(file: string): string | undefined {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch {
    return undefined;
  }
}
