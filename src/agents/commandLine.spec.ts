import { describe, expect, it } from 'vitest';
import { FlagPolicy, launchFlags, programName, rebuildCommand } from './commandLine';

const POLICY: FlagPolicy = {
  drop: ['--continue'],
  dropWithValue: ['--resume'],
  keepWithValue: ['--model', '--append-system-prompt'],
};

describe('the flags of the original launch are carried over to the resume command', () => {
  it('carries nothing over when nothing is known about the original launch', () => {
    expect(rebuildCommand('tool', [], POLICY, ['--continue'])).toBe('tool --continue');
  });

  it('keeps boolean flags and flags that take a value', () => {
    expect(launchFlags(['tool', '--verbose', '--model', 'big'], POLICY)).toEqual(['--verbose', '--model', 'big']);
  });

  it('keeps a value given in --flag=value form as one token', () => {
    expect(launchFlags(['tool', '--model=big'], POLICY)).toEqual(['--model=big']);
  });

  it('drops flags that would select a different session, together with their value', () => {
    expect(launchFlags(['tool', '--resume', 'old', '--continue', '--verbose'], POLICY)).toEqual(['--verbose']);
  });

  it('drops a session flag that was given without a value', () => {
    expect(launchFlags(['tool', '--resume', '--verbose'], POLICY)).toEqual(['--verbose']);
  });

  it('does not replay the initial prompt typed on the original command line', () => {
    expect(launchFlags(['tool', 'fix the failing build', '--model', 'big'], POLICY)).toEqual(['--model', 'big']);
  });

  it('ignores the runtime and script path when the tool was started through node', () => {
    expect(launchFlags(['/usr/bin/node', '/opt/tool/cli.js', '--verbose'], POLICY)).toEqual(['--verbose']);
  });

  it('places the resume arguments right after the executable and quotes values the shell would split', () => {
    const argv = ['tool', '--append-system-prompt', 'be terse; always'];

    expect(rebuildCommand('/opt/bin/tool', argv, POLICY, ['--resume', 'abc'])).toBe(
      "/opt/bin/tool --resume abc --append-system-prompt 'be terse; always'",
    );
  });
});

describe('the program a process runs is read from its command line', () => {
  it('reads the program from a native binary path', () => {
    expect(programName(['/home/dev/.local/bin/codex', '--full-auto'])).toBe('codex');
  });

  it('reads the script name, without extension, when started through a runtime', () => {
    expect(programName(['node', '/opt/gemini/dist/gemini.js'])).toBe('gemini');
  });

  it('reads nothing from an empty command line', () => {
    expect(programName([])).toBeUndefined();
  });
});
