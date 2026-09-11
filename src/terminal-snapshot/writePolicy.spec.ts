import { describe, expect, it } from 'vitest';
import { Snapshot, TerminalRecord } from './snapshot';
import { decideWrite } from './writePolicy';

const snapshot = (...terminals: TerminalRecord[]): Snapshot => ({ version: 2, savedAt: 1, terminals });

describe('saving waits before believing that terminals really went away', () => {
  it('saves right away when the first terminal appears', () => {
    expect(decideWrite(undefined, snapshot({ name: 'zsh' }))).toBe('immediate');
  });

  it('does not save an empty state when nothing was ever saved', () => {
    expect(decideWrite(undefined, snapshot())).toBe('skip');
  });

  it('saves right away when a terminal is added', () => {
    expect(decideWrite(snapshot({ name: 'a' }), snapshot({ name: 'a' }, { name: 'b' }))).toBe('immediate');
  });

  it('saves right away when an agent session starts or ends in an existing terminal', () => {
    const before = snapshot({ name: 'a', cwd: '/x' });
    const after = snapshot({ name: 'a', cwd: '/x', agent: { agent: 'claude', sessionId: 's', launchArgv: [] } });

    expect(decideWrite(before, after)).toBe('immediate');
    expect(decideWrite(after, before)).toBe('immediate');
  });

  it('waits when terminals disappear, since the window may be shutting down', () => {
    expect(decideWrite(snapshot({ name: 'a' }, { name: 'b' }), snapshot({ name: 'a' }))).toBe('deferred');
  });

  it('does nothing when nothing changed apart from the timestamp', () => {
    const before: Snapshot = { version: 2, savedAt: 1, terminals: [{ name: 'a' }] };
    const after: Snapshot = { version: 2, savedAt: 2, terminals: [{ name: 'a' }] };

    expect(decideWrite(before, after)).toBe('skip');
  });
});
