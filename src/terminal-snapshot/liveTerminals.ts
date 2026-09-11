import * as vscode from 'vscode';
import { LiveTerminal } from './snapshot';

export function restorableTerminals(): vscode.Terminal[] {
  return vscode.window.terminals.filter(isRestorable);
}

export async function describeLiveTerminal(terminal: vscode.Terminal): Promise<LiveTerminal> {
  return {
    name: terminal.name,
    shellPid: await terminal.processId,
    cwd: terminal.shellIntegration?.cwd?.fsPath,
  };
}

function isRestorable(terminal: vscode.Terminal): boolean {
  const options = terminal.creationOptions;
  if ('pty' in options) {
    return false;
  }
  return options.isTransient !== true && options.hideFromUser !== true;
}
