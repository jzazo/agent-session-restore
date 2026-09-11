# Contributing

Thanks for helping make agent sessions survive a VS Code restart.

## Setup

```bash
pnpm install
pnpm check      # lint + unit tests + compile — must pass before every commit
pnpm mutation   # Stryker mutation testing (CI runs it on every PR)
```

Press **F5** to launch an Extension Development Host with the extension loaded. Logs go to
the **Agent Session Restore** output channel.

## Ground rules

- **Read `ARCHITECTURE.md` first.** Core code imports nothing from `vscode`, `node:fs` or
  `node:child_process`; adapters stay thin.
- **No comments in source.** If code needs explaining, rename it or extract a function.
- **Tests are `*.spec.ts`** beside the module they cover, named in plain language after the
  behaviour they protect. Cover zero, one, many, boundaries and error paths.
- **ESLint is strict** (`complexity` 5, `max-depth` 3). Decompose rather than disable a rule.
- **Conventional Commits** for messages, e.g. `feat(agents): add aider provider`.
- **Branches** are `<type>/<short-kebab-description>`, e.g. `fix/gemini-resume-flag`.

## Adding an agent

1. Find out how the agent resumes: by exact session id, or only "most recent session here".
2. **Resume by directory** — add a `LatestInDirectorySpec` to `src/agents/catalog.ts` with the
   program names to recognise, the resume arguments, and a flag policy. Add it to
   `LATEST_IN_DIRECTORY_AGENTS`, add its id to `AGENT_IDS`, its default executable to
   `DEFAULT_EXECUTABLES`, and a `properties` entry under `agentSessionRestore.executables`
   in `package.json`.
3. **Resume by exact session** — create `src/agents/<agent>/` with a provider class that
   implements `AgentProvider` and whatever reader it needs, then register it in
   `src/agents/index.ts`.
4. Add specs for detection and for the resume command, including the case where the
   original launch already contained a resume flag.
5. Document the agent and its fidelity in `README.md`.

## Reporting a bug

Include the OS, the agent and its version, the terminal shell, and the relevant lines from
the **Agent Session Restore** output channel.
