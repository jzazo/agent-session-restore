import * as vscode from 'vscode';
import { Snapshot, isSnapshot } from './snapshot';

const STORAGE_KEY = 'agentSessionRestore.snapshot';

export class SnapshotStore {
  constructor(private readonly memento: vscode.Memento) {}

  load(): Snapshot | undefined {
    const stored = this.memento.get<unknown>(STORAGE_KEY);
    return isSnapshot(stored) ? stored : undefined;
  }

  save(snapshot: Snapshot): Thenable<void> {
    return this.memento.update(STORAGE_KEY, snapshot);
  }
}
