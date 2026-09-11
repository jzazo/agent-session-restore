import { TerminalRecord } from '../terminal-snapshot/snapshot';

export type RestoreAction =
  | { readonly kind: 'create'; readonly record: TerminalRecord }
  | { readonly kind: 'resume-in-existing'; readonly record: TerminalRecord; readonly existingIndex: number };

export function planRestore(saved: readonly TerminalRecord[], existingNames: readonly string[]): RestoreAction[] {
  const unclaimed: Array<string | undefined> = [...existingNames];
  return saved.flatMap<RestoreAction>((record) => {
    const existingIndex = unclaimed.indexOf(record.name);
    if (existingIndex === -1) {
      return [{ kind: 'create', record }];
    }
    unclaimed[existingIndex] = undefined;
    return record.agent === undefined ? [] : [{ kind: 'resume-in-existing', record, existingIndex }];
  });
}
