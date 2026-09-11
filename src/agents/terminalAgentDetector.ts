import { ProcessInfo, ProcessNode, ProcessTree } from '../processes';
import { descendantsOf, groupByOwningShell, parentLookup } from '../processes/processTree';
import { AgentProvider, AgentSession } from './agentProvider';

export class TerminalAgentDetector {
  constructor(
    private readonly tree: ProcessTree,
    private readonly providers: readonly AgentProvider[],
  ) {}

  async sessionsByShell(shellPids: ReadonlySet<number>): Promise<Map<number, AgentSession>> {
    const nodes = await this.tree.nodes();
    const candidates = descendantsOf(shellPids, nodes).map((node) => this.describe(node));
    const detected = await Promise.all(this.providers.map((provider) => provider.detect(candidates)));
    return groupByOwningShell(detected.flat(), shellPids, parentLookup(nodes));
  }

  private describe(node: ProcessNode): ProcessInfo {
    return { ...node, argv: this.tree.argvOf(node.pid), cwd: this.tree.cwdOf(node.pid) };
  }
}
