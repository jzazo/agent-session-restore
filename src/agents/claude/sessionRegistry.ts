import { promises as fs } from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { RegistryEntry, parseRegistryEntry } from './registryEntry';

export function claudeSessionsDir(env: NodeJS.ProcessEnv = process.env): string {
  const configDir = env.CLAUDE_CONFIG_DIR ?? path.join(os.homedir(), '.claude');
  return path.join(configDir, 'sessions');
}

export class SessionRegistry {
  constructor(
    private readonly directory: string,
    private readonly isAlive: (pid: number) => boolean,
  ) {}

  async liveEntries(): Promise<RegistryEntry[]> {
    const files = await this.entryFiles();
    const entries = await Promise.all(files.map((file) => this.readEntry(file)));
    return entries.filter((entry): entry is RegistryEntry => entry !== undefined && this.isAlive(entry.pid));
  }

  private async entryFiles(): Promise<string[]> {
    try {
      const names = await fs.readdir(this.directory);
      return names.filter((name) => name.endsWith('.json')).map((name) => path.join(this.directory, name));
    } catch {
      return [];
    }
  }

  private async readEntry(file: string): Promise<RegistryEntry | undefined> {
    try {
      return parseRegistryEntry(await fs.readFile(file, 'utf8'));
    } catch {
      return undefined;
    }
  }
}
