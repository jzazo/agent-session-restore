import { AGENT_IDS, AgentId } from '../agents';

export type Executables = Readonly<Record<AgentId, string>>;

export const DEFAULT_EXECUTABLES: Executables = {
  claude: 'claude',
  codex: 'codex',
  copilot: 'copilot',
  gemini: 'gemini',
  opencode: 'opencode',
};

export function executablesFrom(configured: unknown): Executables {
  const overrides = isRecord(configured) ? configured : {};
  const entries = AGENT_IDS.map((id) => [id, executableFor(overrides[id], id)] as const);
  return Object.fromEntries(entries) as Executables;
}

function executableFor(value: unknown, id: AgentId): string {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : DEFAULT_EXECUTABLES[id];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
