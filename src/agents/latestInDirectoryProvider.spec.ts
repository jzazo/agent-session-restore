import { describe, expect, it } from 'vitest';
import { ProcessInfo } from '../processes';
import { CODEX, COPILOT, GEMINI, OPENCODE } from './catalog';
import { LatestInDirectoryProvider } from './latestInDirectoryProvider';

const process = (pid: number, argv: string[]): ProcessInfo => ({ pid, ppid: 1, argv, cwd: '/home/dev/api' });
const processWithUnknownCwd = (pid: number, argv: string[]): ProcessInfo => ({ pid, ppid: 1, argv });

describe('agents without a session registry are recognised by the program running under the terminal', () => {
  it('recognises a Codex process by its program name and records where it runs', async () => {
    const sessions = await new LatestInDirectoryProvider(CODEX).detect([process(300, ['codex', '--full-auto'])]);

    expect(sessions).toEqual([{ agent: 'codex', pid: 300, cwd: '/home/dev/api', launchArgv: ['codex', '--full-auto'] }]);
  });

  it('recognises a Copilot CLI started through node by its script name', async () => {
    const sessions = await new LatestInDirectoryProvider(COPILOT).detect([process(300, ['/usr/bin/node', '/opt/copilot/copilot.js'])]);

    expect(sessions.map((session) => session.agent)).toEqual(['copilot']);
  });

  it('ignores unrelated processes such as the shell itself or a build tool', async () => {
    const provider = new LatestInDirectoryProvider(GEMINI);

    expect(await provider.detect([process(1, ['bash']), process(2, ['node', 'esbuild.js'])])).toEqual([]);
  });

  it('skips an agent whose working directory cannot be read, since it could not be resumed in place', async () => {
    expect(await new LatestInDirectoryProvider(OPENCODE).detect([processWithUnknownCwd(300, ['opencode'])])).toEqual([]);
  });
});

describe('agents without a session registry resume their latest session in the saved directory', () => {
  it('resumes Codex with its most recent session in that directory, keeping model and sandbox flags', () => {
    const command = new LatestInDirectoryProvider(CODEX).resumeCommand('codex', {
      agent: 'codex',
      launchArgv: ['codex', '--full-auto', '-m', 'gpt-5-codex', 'fix the tests'],
    });

    expect(command).toBe('codex resume --last -m gpt-5-codex');
  });

  it('does not repeat a resume that was already part of the original Codex command', () => {
    const command = new LatestInDirectoryProvider(CODEX).resumeCommand('codex', {
      agent: 'codex',
      launchArgv: ['codex', 'resume', '--last'],
    });

    expect(command).toBe('codex resume --last');
  });

  it('continues the most recent Copilot CLI session without re-sending an earlier resume target', () => {
    const command = new LatestInDirectoryProvider(COPILOT).resumeCommand('copilot', {
      agent: 'copilot',
      launchArgv: ['copilot', '--resume', 'old-session', '--model', 'gpt-5'],
    });

    expect(command).toBe('copilot --continue --model gpt-5');
  });

  it('resumes the latest Gemini CLI session of the project', () => {
    const command = new LatestInDirectoryProvider(GEMINI).resumeCommand('gemini', {
      agent: 'gemini',
      launchArgv: ['gemini', '--resume', '3', '-m', 'gemini-2.5-pro'],
    });

    expect(command).toBe('gemini --resume latest -m gemini-2.5-pro');
  });

  it('continues the last OpenCode session using the configured executable path', () => {
    const command = new LatestInDirectoryProvider(OPENCODE).resumeCommand('/opt/bin/opencode', {
      agent: 'opencode',
      launchArgv: ['opencode', '-s', 'ses_123'],
    });

    expect(command).toBe('/opt/bin/opencode --continue');
  });
});
