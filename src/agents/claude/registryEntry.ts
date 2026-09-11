export interface RegistryEntry {
  readonly pid: number;
  readonly sessionId: string;
  readonly cwd: string;
  readonly name?: string;
}

const SESSION_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isSessionId(value: unknown): value is string {
  return typeof value === 'string' && SESSION_ID_PATTERN.test(value);
}

export function parseRegistryEntry(json: string): RegistryEntry | undefined {
  const entry = parseJson(json);
  return isRecord(entry) ? toRegistryEntry(entry) : undefined;
}

function toRegistryEntry(entry: Record<string, unknown>): RegistryEntry | undefined {
  const { pid, sessionId, cwd, name } = entry;
  if (!isPid(pid) || !isSessionId(sessionId) || typeof cwd !== 'string') {
    return undefined;
  }
  return { pid, sessionId, cwd, name: optionalString(name) };
}

function optionalString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

function isPid(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parseJson(json: string): unknown {
  try {
    return JSON.parse(json);
  } catch {
    return undefined;
  }
}
