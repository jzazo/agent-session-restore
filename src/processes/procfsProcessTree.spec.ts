import { describe, expect, it } from 'vitest';
import { parentPidFromStat } from './procfsProcessTree';

describe('the parent process is read from a Linux /proc stat line', () => {
  it('reads the parent pid after the command name', () => {
    expect(parentPidFromStat('6096 (claude) S 5506 6096 5506 0 -1 4194560 1')).toBe(5506);
  });

  it('is not confused by a command name containing parentheses and spaces', () => {
    expect(parentPidFromStat('42 (my (odd) shell) R 7 42 7 0')).toBe(7);
  });

  it('keeps the kernel root process, whose parent is pid zero', () => {
    expect(parentPidFromStat('1 (systemd) S 0 1 1 0')).toBe(0);
  });

  it('reports no parent for an unreadable line', () => {
    expect(parentPidFromStat('')).toBeUndefined();
  });
});
