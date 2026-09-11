import { describe, expect, it } from 'vitest';
import { TerminalRecord } from '../terminal-snapshot/snapshot';
import { planRestore } from './planRestore';

const AGENT = { agent: 'claude', sessionId: '12175766-dff1-45b5-bfd7-18fba6f4ddcf', launchArgv: ['claude'] } as const;
const plain = (name: string): TerminalRecord => ({ name, cwd: '/work' });
const withAgent = (name: string): TerminalRecord => ({ name, cwd: '/work', agent: AGENT });

describe('restoring works with the terminals VS Code already brought back on its own', () => {
  it('creates nothing when nothing was saved', () => {
    expect(planRestore([], ['zsh'])).toEqual([]);
  });

  it('creates a saved terminal that is missing', () => {
    expect(planRestore([plain('api')], [])).toEqual([{ kind: 'create', record: plain('api') }]);
  });

  it('leaves a plain terminal alone when VS Code already revived it', () => {
    expect(planRestore([plain('api')], ['api'])).toEqual([]);
  });

  it('resumes the agent inside the revived terminal of the same name', () => {
    expect(planRestore([withAgent('api')], ['other', 'api'])).toEqual([
      { kind: 'resume-in-existing', record: withAgent('api'), existingIndex: 1 },
    ]);
  });

  it('creates a fresh terminal and resumes the agent there when none matches', () => {
    expect(planRestore([withAgent('api')], ['web'])).toEqual([{ kind: 'create', record: withAgent('api') }]);
  });

  it('claims each revived terminal only once when several share a name', () => {
    expect(planRestore([withAgent('zsh'), withAgent('zsh'), plain('zsh')], ['zsh', 'zsh'])).toEqual([
      { kind: 'resume-in-existing', record: withAgent('zsh'), existingIndex: 0 },
      { kind: 'resume-in-existing', record: withAgent('zsh'), existingIndex: 1 },
      { kind: 'create', record: plain('zsh') },
    ]);
  });
});
