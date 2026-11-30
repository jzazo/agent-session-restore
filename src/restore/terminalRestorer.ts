import * as fs from 'node:fs';
import * as vscode from 'vscode';
import { AgentId, AgentProvider, AgentSessionRecord, TerminalAgentDetector } from '../agents';
import { shellKindFor } from '../agents/commandLine';
import { restorableTerminals } from '../terminal-snapshot/liveTerminals';
import { Snapshot, TerminalRecord } from '../terminal-snapshot/snapshot';
import { Executables } from './executables';
import { RestoreAction, planRestore } from './planRestore';

export interface RestorerOptions {
  readonly executables: Executables;
  readonly shellReadyTimeoutMs: number;
}

export class TerminalRestorer {
  constructor(
    private readonly providers: ReadonlyMap<AgentId, AgentProvider>,
    private readonly detector: TerminalAgentDetector,
    private readonly log: vscode.LogOutputChannel,
    private readonly options: RestorerOptions,
  ) {}

  async restore(snapshot: Snapshot): Promise<number> {
    const existing = restorableTerminals();
    const actions = planRestore(snapshot.terminals, existing.map((terminal) => terminal.name));
    for (const action of actions) {
      await this.perform(action, existing);
    }
    return actions.length;
  }

  private async perform(action: RestoreAction, existing: readonly vscode.Terminal[]): Promise<void> {
    const terminal = action.kind === 'create' ? createTerminal(action.record) : existing[action.existingIndex];
    if (terminal === undefined) {
      return;
    }
    this.log.info(`${action.kind}: "${action.record.name}" in ${action.record.cwd ?? 'default cwd'}`);
    if (action.record.agent !== undefined) {
      await this.resumeSafely(terminal, action.record.agent);
    }
  }

  private async resumeSafely(terminal: vscode.Terminal, agent: AgentSessionRecord): Promise<void> {
    try {
      await this.resumeAgent(terminal, agent);
    } catch (error) {
      this.log.warn(`"${terminal.name}": ${String(error)}`);
    }
  }

  private async resumeAgent(terminal: vscode.Terminal, agent: AgentSessionRecord): Promise<void> {
    const provider = this.providers.get(agent.agent);
    if (provider === undefined) {
      this.log.warn(`"${terminal.name}": no provider for agent "${agent.agent}"; not resuming.`);
      return;
    }
    await waitForShell(terminal, this.options.shellReadyTimeoutMs);
    if (await this.hasLiveAgent(terminal)) {
      this.log.info(`"${terminal.name}" already runs an agent; not resuming.`);
      return;
    }
    const pid = await terminal.processId;
    const shell = pid === undefined ? vscode.env.shell : this.detector.shellPathOf(pid) ?? vscode.env.shell;
    const command = provider.resumeCommand(this.options.executables[agent.agent], agent, shellKindFor(shell));
    this.log.info(`"${terminal.name}": ${command}`);
    terminal.sendText(command, true);
  }

  private async hasLiveAgent(terminal: vscode.Terminal): Promise<boolean> {
    const shellPid = await terminal.processId;
    if (shellPid === undefined) {
      return false;
    }
    return this.detector.hasLiveAgent(shellPid);
  }
}

function createTerminal(record: TerminalRecord): vscode.Terminal {
  const cwd = record.cwd !== undefined && fs.existsSync(record.cwd) ? record.cwd : undefined;
  return vscode.window.createTerminal({ name: record.name, cwd });
}

function waitForShell(terminal: vscode.Terminal, timeoutMs: number): Promise<void> {
  if (terminal.shellIntegration !== undefined) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const finish = (): void => {
      clearTimeout(timer);
      listener.dispose();
      resolve();
    };
    const listener = vscode.window.onDidChangeTerminalShellIntegration((event) => {
      if (event.terminal === terminal) {
        finish();
      }
    });
    const timer = setTimeout(finish, timeoutMs);
  });
}
