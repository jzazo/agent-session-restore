import { describe, expect, it } from 'vitest';
import { ProcessInfo } from '../../processes';
import { ClaudeProvider } from './claudeProvider';
import { RegistryEntry } from './registryEntry';
import { SessionRegistry } from './sessionRegistry';

const SESSION = '12175766-dff1-45b5-bfd7-18fba6f4ddcf';

const registryWith = (...entries: RegistryEntry[]): SessionRegistry =>
  ({ liveEntries: () => Promise.resolve(entries) }) as unknown as SessionRegistry;

const process = (pid: number, argv: string[], cwd = '/home/dev/api'): ProcessInfo => ({ pid, ppid: 1, argv, cwd });

describe('Claude Code sessions are identified exactly through the registry Claude writes for each process', () => {
  it('reports the exact session id, name, directory and launch arguments of a Claude process found under a terminal', async () => {
    const provider = new ClaudeProvider(registryWith({ pid: 200, sessionId: SESSION, cwd: '/home/dev/api', name: 'api-3f' }));

    const sessions = await provider.detect([process(200, ['claude', '--model', 'opus'])]);

    expect(sessions).toEqual([
      { agent: 'claude', pid: 200, cwd: '/home/dev/api', sessionId: SESSION, name: 'api-3f', launchArgv: ['claude', '--model', 'opus'] },
    ]);
  });

  it('ignores registry entries for Claude processes that are not under any open terminal', async () => {
    const provider = new ClaudeProvider(registryWith({ pid: 200, sessionId: SESSION, cwd: '/home/dev/api' }));

    expect(await provider.detect([process(300, ['claude'])])).toEqual([]);
  });

  it('resumes the exact session with the original permission and model flags', () => {
    const provider = new ClaudeProvider(registryWith());

    const command = provider.resumeCommand('claude', {
      agent: 'claude',
      sessionId: SESSION,
      launchArgv: ['claude', '--dangerously-skip-permissions', '--model', 'opus'],
    });

    expect(command).toBe(`claude --resume ${SESSION} --dangerously-skip-permissions --model opus`);
  });

  it('replaces the session that was resumed last time with the one saved now', () => {
    const provider = new ClaudeProvider(registryWith());

    const command = provider.resumeCommand('claude', {
      agent: 'claude',
      sessionId: SESSION,
      launchArgv: ['claude', '--resume', 'aaaaaaaa-0000-0000-0000-000000000001', '--model', 'opus'],
    });

    expect(command).toBe(`claude --resume ${SESSION} --model opus`);
  });

  it('falls back to continuing the latest conversation when no session id was recorded', () => {
    const provider = new ClaudeProvider(registryWith());

    expect(provider.resumeCommand('claude', { agent: 'claude', launchArgv: ['claude'] })).toBe('claude --continue');
  });
});
