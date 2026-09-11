import { describe, expect, it } from 'vitest';
import { parsePidTable } from './psProcessTree';

describe('the process table is read from ps output on macOS', () => {
  it('reads pid and parent pid pairs, ignoring padding and blank lines', () => {
    const output = '    1     0\n  501     1\n\n 6096  5506\n';

    expect(parsePidTable(output)).toEqual([
      { pid: 1, ppid: 0 },
      { pid: 501, ppid: 1 },
      { pid: 6096, ppid: 5506 },
    ]);
  });

  it('reads nothing when ps produced no output', () => {
    expect(parsePidTable('')).toEqual([]);
  });
});
