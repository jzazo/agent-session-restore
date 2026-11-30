import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AgentProvider, TerminalAgentDetector } from '../agents';
import { CopilotProvider } from '../agents/copilot/copilotProvider';
import { CopilotSessionRegistry } from '../agents/copilot/sessionRegistry';
import { Snapshot } from '../terminal-snapshot/snapshot';
import { DEFAULT_EXECUTABLES } from './executables';
import { TerminalRestorer } from './terminalRestorer';

const mocks = vi.hoisted(() => ({
  terminals: [] as unknown[],
  createTerminal: vi.fn(),
  warn: vi.fn(),
  info: vi.fn(),
}));

vi.mock('vscode', () => ({
  env: { shell: 'C:\\Program Files\\PowerShell\\7\\pwsh.exe' },
  window: {
    get terminals() { return mocks.terminals; },
    createTerminal: mocks.createTerminal,
    onDidChangeTerminalShellIntegration: vi.fn(() => ({ dispose: vi.fn() })),
  },
}));

const SESSION = 'aaaaaaaa-0000-0000-0000-000000000001';
const OTHER = 'aaaaaaaa-0000-0000-0000-000000000002';
const agent = (sessionId: string | undefined = SESSION) => ({ agent: 'copilot' as const, sessionId, launchArgv: ['copilot.exe'] });
const terminal = (name: string) => ({
  name, processId: Promise.resolve(100), shellIntegration: {}, creationOptions: {}, sendText: vi.fn(),
});
const snapshot = (...sessionIds: Array<string | undefined>): Snapshot => ({
  version: 2, savedAt: 1,
  terminals: sessionIds.map((id, index) => ({ name: `copilot-${index}`, agent: agent(id) })),
});

beforeEach(() => {
  vi.clearAllMocks();
  mocks.terminals = [];
  mocks.createTerminal.mockImplementation(({ name }: { name: string }) => {
    const created = terminal(name);
    mocks.terminals.push(created);
    return created;
  });
});

function restorer(live = false): TerminalRestorer {
  const provider = new CopilotProvider({} as CopilotSessionRegistry);
  const detector = {
    hasLiveAgent: async () => live,
    shellPathOf: () => 'C:\\Program Files\\PowerShell\\7\\pwsh.exe',
  } as unknown as TerminalAgentDetector;
  return new TerminalRestorer(
    new Map([['copilot', provider as AgentProvider]]), detector,
    { info: mocks.info, warn: mocks.warn } as never,
    { executables: DEFAULT_EXECUTABLES, shellReadyTimeoutMs: 0 },
  );
}

describe('saved sessions are restored through VS Code APIs without window focus or keyboard automation', () => {
  it('creates separate terminals and resumes the exact session recorded in each', async () => {
    await restorer().restore(snapshot(SESSION, OTHER));

    expect(mocks.createTerminal).toHaveBeenCalledTimes(2);
    const created = mocks.terminals as ReturnType<typeof terminal>[];
    expect(created[0]?.sendText).toHaveBeenCalledWith(`& copilot --resume ${SESSION}`, true);
    expect(created[1]?.sendText).toHaveBeenCalledWith(`& copilot --resume ${OTHER}`, true);
  });

  it('resumes inside a terminal VS Code already revived rather than creating a duplicate tab', async () => {
    const revived = terminal('copilot-0');
    mocks.terminals = [revived];

    await restorer().restore(snapshot(SESSION));

    expect(mocks.createTerminal).not.toHaveBeenCalled();
    expect(revived.sendText).toHaveBeenCalledWith(`& copilot --resume ${SESSION}`, true);
  });

  it('never sends a command into an agent that is still running after a reload', async () => {
    const revived = terminal('copilot-0');
    mocks.terminals = [revived];

    await restorer(true).restore(snapshot(SESSION));

    expect(mocks.createTerminal).not.toHaveBeenCalled();
    expect(revived.sendText).not.toHaveBeenCalled();
  });

  it('skips legacy records with no exact ID and continues restoring the other terminals', async () => {
    const saved = snapshot(SESSION, OTHER);
    const legacy: Snapshot = { ...saved, terminals: [{ name: 'legacy', agent: { agent: 'copilot', launchArgv: [] } }, ...saved.terminals] };

    await restorer().restore(legacy);

    expect((mocks.terminals[0] as ReturnType<typeof terminal>).sendText).not.toHaveBeenCalled();
    expect(mocks.warn).toHaveBeenCalledWith(expect.stringContaining('No exact Copilot session ID'));
    expect((mocks.terminals[1] as ReturnType<typeof terminal>).sendText).toHaveBeenCalledWith(`& copilot --resume ${SESSION}`, true);
  });
});
