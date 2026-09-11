import { Snapshot, TerminalRecord } from './snapshot';

export type WriteDecision = 'skip' | 'immediate' | 'deferred';

export function decideWrite(previous: Snapshot | undefined, next: Snapshot): WriteDecision {
  if (previous === undefined) {
    return next.terminals.length === 0 ? 'skip' : 'immediate';
  }
  if (sameTerminals(previous.terminals, next.terminals)) {
    return 'skip';
  }
  return next.terminals.length < previous.terminals.length ? 'deferred' : 'immediate';
}

function sameTerminals(a: readonly TerminalRecord[], b: readonly TerminalRecord[]): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}
