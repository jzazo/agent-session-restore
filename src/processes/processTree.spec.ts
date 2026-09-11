import { describe, expect, it } from 'vitest';
import { ProcessNode, descendantsOf, groupByOwningShell, owningShell, parentLookup } from './processTree';

const tree = (...pairs: Array<[pid: number, ppid: number]>): ProcessNode[] => pairs.map(([pid, ppid]) => ({ pid, ppid }));

describe('the processes started from a terminal shell are found beneath it', () => {
  it('finds nothing beneath a shell that has not started anything', () => {
    expect(descendantsOf(new Set([5]), tree([5, 1], [9, 1]))).toEqual([]);
  });

  it('finds a direct child of the shell', () => {
    expect(descendantsOf(new Set([5]), tree([5, 1], [6, 5]))).toEqual([{ pid: 6, ppid: 5 }]);
  });

  it('finds grandchildren started through a wrapper', () => {
    expect(descendantsOf(new Set([5]), tree([5, 1], [6, 5], [7, 6]))).toEqual([
      { pid: 6, ppid: 5 },
      { pid: 7, ppid: 6 },
    ]);
  });

  it('finds the children of several shells at once', () => {
    const found = descendantsOf(new Set([5, 8]), tree([5, 1], [8, 1], [6, 5], [9, 8]));

    expect(found.map((node) => node.pid).sort()).toEqual([6, 9]);
  });

  it('terminates on a cyclic table', () => {
    expect(descendantsOf(new Set([5]), tree([6, 5], [5, 6]))).toEqual([{ pid: 6, ppid: 5 }]);
  });
});

describe('an agent process is attributed to the terminal shell it was started from', () => {
  it('finds the shell when the agent is its direct child', () => {
    expect(owningShell(6096, new Set([5506]), parentLookup(tree([6096, 5506], [5506, 3874])))).toBe(5506);
  });

  it('finds the shell through a wrapper between the shell and the agent', () => {
    expect(owningShell(700, new Set([500]), parentLookup(tree([700, 600], [600, 500], [500, 1])))).toBe(500);
  });

  it('attributes nothing when the agent was launched outside every open terminal', () => {
    expect(owningShell(700, new Set([500]), parentLookup(tree([700, 600], [600, 1])))).toBeUndefined();
  });

  it('gives up on a cyclic process tree instead of spinning forever', () => {
    expect(owningShell(700, new Set([500]), parentLookup(tree([700, 600], [600, 700])))).toBeUndefined();
  });
});

describe('each terminal is paired with at most one agent session', () => {
  it('pairs two shells with their own sessions', () => {
    const byShell = groupByOwningShell([{ pid: 11, id: 'a' }, { pid: 12, id: 'b' }], new Set([1, 2]), parentLookup(tree([11, 1], [12, 2])));

    expect(byShell.get(1)?.id).toBe('a');
    expect(byShell.get(2)?.id).toBe('b');
  });

  it('keeps the first session found when two agents share one shell', () => {
    const byShell = groupByOwningShell([{ pid: 11, id: 'a' }, { pid: 12, id: 'b' }], new Set([1]), parentLookup(tree([11, 1], [12, 1])));

    expect(byShell.get(1)?.id).toBe('a');
    expect(byShell.size).toBe(1);
  });

  it('pairs nothing when there are no open terminals', () => {
    expect(groupByOwningShell([{ pid: 11 }], new Set(), parentLookup([])).size).toBe(0);
  });
});
