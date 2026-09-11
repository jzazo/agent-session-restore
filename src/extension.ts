import * as vscode from 'vscode';
import { AgentId, AgentProvider, AgentSessionRecord, TerminalAgentDetector, createAgentProviders, providersById } from './agents';
import { createProcessTree } from './processes';
import { Executables, executablesFrom } from './restore/executables';
import { TerminalRestorer } from './restore/terminalRestorer';
import { TerminalRecord } from './terminal-snapshot/snapshot';
import { SnapshotStore } from './terminal-snapshot/snapshotStore';
import { TerminalTracker } from './terminal-snapshot/terminalTracker';

const SETTLE_MS = 2500;

interface Settings {
  readonly autoRestore: boolean;
  readonly pollIntervalMs: number;
  readonly executables: Executables;
  readonly shellReadyTimeoutMs: number;
}

export async function activate(context: vscode.ExtensionContext): Promise<void> {
  const log = vscode.window.createOutputChannel('Agent Session Restore', { log: true });
  const settings = readSettings();
  const tree = createProcessTree();
  const providers = providersById(createAgentProviders(tree));
  const detector = new TerminalAgentDetector(tree, [...providers.values()]);
  const store = new SnapshotStore(context.workspaceState);
  const restorer = new TerminalRestorer(providers, detector, log, settings);
  const tracker = new TerminalTracker(store, detector, tree, log, { pollIntervalMs: settings.pollIntervalMs, settleMs: SETTLE_MS });

  context.subscriptions.push(
    log,
    tracker,
    vscode.commands.registerCommand('agentSessionRestore.restoreNow', () => restoreSaved(store, restorer, log, 'manual')),
    vscode.commands.registerCommand('agentSessionRestore.showSaved', () => showSaved(store, providers)),
  );

  if (settings.autoRestore) {
    await restoreSaved(store, restorer, log, 'startup');
  }
  tracker.start();
}

function readSettings(): Settings {
  const config = vscode.workspace.getConfiguration('agentSessionRestore');
  return {
    autoRestore: config.get<boolean>('autoRestore', true),
    pollIntervalMs: config.get<number>('pollIntervalSeconds', 5) * 1000,
    executables: executablesFrom(config.get('executables')),
    shellReadyTimeoutMs: config.get<number>('shellReadyTimeoutMs', 4000),
  };
}

async function restoreSaved(
  store: SnapshotStore,
  restorer: TerminalRestorer,
  log: vscode.LogOutputChannel,
  trigger: 'startup' | 'manual',
): Promise<void> {
  const snapshot = store.load();
  if (snapshot === undefined) {
    log.info(`${trigger}: nothing saved for this workspace.`);
    return;
  }
  const touched = await restorer.restore(snapshot);
  log.info(`${trigger}: restored ${touched} of ${snapshot.terminals.length} saved terminal(s).`);
  if (trigger === 'manual') {
    void vscode.window.showInformationMessage(`Agent Session Restore: restored ${touched} terminal(s).`);
  }
}

async function showSaved(store: SnapshotStore, providers: ReadonlyMap<AgentId, AgentProvider>): Promise<void> {
  const snapshot = store.load();
  if (snapshot === undefined || snapshot.terminals.length === 0) {
    void vscode.window.showInformationMessage('Agent Session Restore: nothing saved for this workspace yet.');
    return;
  }
  await vscode.window.showQuickPick(
    snapshot.terminals.map((terminal) => describeSaved(terminal, providers)),
    { title: `Saved ${new Date(snapshot.savedAt).toLocaleString()}` },
  );
}

function describeSaved(terminal: TerminalRecord, providers: ReadonlyMap<AgentId, AgentProvider>): vscode.QuickPickItem {
  return {
    label: terminal.name,
    description: terminal.agent === undefined ? 'no agent session' : describeAgent(terminal.agent, providers),
    detail: terminal.cwd,
  };
}

function describeAgent(agent: AgentSessionRecord, providers: ReadonlyMap<AgentId, AgentProvider>): string {
  const agentName = providers.get(agent.agent)?.displayName ?? agent.agent;
  return `${agentName}: ${agent.name ?? agent.sessionId ?? 'latest session'}`;
}
