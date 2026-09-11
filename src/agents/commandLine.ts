import * as path from 'node:path';

export interface FlagPolicy {
  readonly drop: readonly string[];
  readonly dropWithValue: readonly string[];
  readonly keepWithValue: readonly string[];
}

type FlagKind = keyof FlagPolicy | 'keep';

interface Classification {
  readonly keep: string[];
  readonly width: number;
}

const CLASSIFIERS: Record<FlagKind, (token: string, value: string | undefined) => Classification> = {
  drop: () => ({ keep: [], width: 1 }),
  dropWithValue: (_token, value) => ({ keep: [], width: value === undefined ? 1 : 2 }),
  keepWithValue: (token, value) => (value === undefined ? { keep: [token], width: 1 } : { keep: [token, value], width: 2 }),
  keep: (token) => ({ keep: [token], width: 1 }),
};

const RUNTIME_LAUNCHERS = new Set(['node', 'bun', 'deno', 'tsx']);
const SCRIPT_EXTENSION = /\.(m|c)?js$/;
const SAFE_TOKEN = /^[\w@%+=:,./-]+$/;

export function rebuildCommand(
  executable: string,
  launchArgv: readonly string[],
  policy: FlagPolicy,
  resumeArgs: readonly string[],
): string {
  return [executable, ...resumeArgs, ...launchFlags(launchArgv, policy)].map(shellQuote).join(' ');
}

export function launchFlags(argv: readonly string[], policy: FlagPolicy): string[] {
  const kinds = flagKinds(policy);
  const tokens = argumentsOf(argv);
  const kept: string[] = [];
  let index = 0;
  while (index < tokens.length) {
    const classification = classify(tokens[index] ?? '', tokens[index + 1], kinds);
    kept.push(...classification.keep);
    index += classification.width;
  }
  return kept;
}

export function programName(argv: readonly string[]): string | undefined {
  const [executable, script] = argv;
  if (executable === undefined) {
    return undefined;
  }
  const program = RUNTIME_LAUNCHERS.has(path.basename(executable)) ? script : executable;
  return program === undefined ? undefined : path.basename(program).replace(SCRIPT_EXTENSION, '');
}

function argumentsOf(argv: readonly string[]): readonly string[] {
  const [executable, ...rest] = argv;
  if (executable === undefined) {
    return [];
  }
  return RUNTIME_LAUNCHERS.has(path.basename(executable)) ? rest.slice(1) : rest;
}

function flagKinds(policy: FlagPolicy): Map<string, FlagKind> {
  const kinds = new Map<string, FlagKind>();
  for (const kind of ['drop', 'dropWithValue', 'keepWithValue'] as const) {
    policy[kind].forEach((flag) => kinds.set(flag, kind));
  }
  return kinds;
}

function classify(token: string, next: string | undefined, kinds: ReadonlyMap<string, FlagKind>): Classification {
  if (!token.startsWith('-')) {
    return { keep: [], width: 1 };
  }
  const kind = kinds.get(flagName(token)) ?? 'keep';
  return CLASSIFIERS[kind](token, valueFollowing(token, next));
}

function valueFollowing(token: string, next: string | undefined): string | undefined {
  const hasInlineValue = token.includes('=');
  return !hasInlineValue && next !== undefined && !next.startsWith('-') ? next : undefined;
}

function flagName(token: string): string {
  return token.split('=', 1)[0] ?? token;
}

function shellQuote(token: string): string {
  return SAFE_TOKEN.test(token) ? token : `'${token.replaceAll("'", `'\\''`)}'`;
}
