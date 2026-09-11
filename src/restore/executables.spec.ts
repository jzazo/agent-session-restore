import { describe, expect, it } from 'vitest';
import { DEFAULT_EXECUTABLES, executablesFrom } from './executables';

describe('each agent is resumed with the command the user configured, or its default name', () => {
  it('uses the default command names when nothing is configured', () => {
    expect(executablesFrom(undefined)).toEqual(DEFAULT_EXECUTABLES);
  });

  it('overrides one agent and keeps the defaults for the rest', () => {
    expect(executablesFrom({ claude: '/opt/bin/claude' })).toEqual({ ...DEFAULT_EXECUTABLES, claude: '/opt/bin/claude' });
  });

  it('falls back to the default when the configured value is blank or not text', () => {
    expect(executablesFrom({ codex: '   ', gemini: 42 })).toEqual(DEFAULT_EXECUTABLES);
  });

  it('ignores agents this build does not know', () => {
    expect(executablesFrom({ aider: 'aider' })).toEqual(DEFAULT_EXECUTABLES);
  });
});
