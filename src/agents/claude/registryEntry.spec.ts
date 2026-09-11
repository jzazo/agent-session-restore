import { describe, expect, it } from 'vitest';
import { parseRegistryEntry } from './registryEntry';

describe('a running Claude Code process is recognised from its registry entry', () => {
  it('reads the pid, session id, working directory and name', () => {
    const entry = JSON.stringify({
      pid: 49411,
      sessionId: '12175766-dff1-45b5-bfd7-18fba6f4ddcf',
      cwd: '/home/dev/project',
      name: 'project-d5',
      status: 'idle',
    });

    expect(parseRegistryEntry(entry)).toEqual({
      pid: 49411,
      sessionId: '12175766-dff1-45b5-bfd7-18fba6f4ddcf',
      cwd: '/home/dev/project',
      name: 'project-d5',
    });
  });

  it('accepts an entry that has no derived name yet', () => {
    const entry = JSON.stringify({ pid: 7, sessionId: '12175766-dff1-45b5-bfd7-18fba6f4ddcf', cwd: '/tmp/x' });

    expect(parseRegistryEntry(entry)?.name).toBeUndefined();
  });

  it('ignores a half-written or corrupt entry', () => {
    expect(parseRegistryEntry('{"pid": 12, "sessionId": ')).toBeUndefined();
  });

  it('ignores an entry whose session id is not a UUID, so nothing unexpected reaches the shell', () => {
    const entry = JSON.stringify({ pid: 7, sessionId: 'abc; rm -rf ~', cwd: '/tmp/x' });

    expect(parseRegistryEntry(entry)).toBeUndefined();
  });

  it('ignores an entry without a usable pid', () => {
    const entry = JSON.stringify({ pid: '49411', sessionId: '12175766-dff1-45b5-bfd7-18fba6f4ddcf', cwd: '/tmp/x' });

    expect(parseRegistryEntry(entry)).toBeUndefined();
  });
});
