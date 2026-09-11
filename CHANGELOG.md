# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses
[Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- Save open integrated terminals per workspace and recreate them on window open.
- Resume the exact Claude Code session that was running in each terminal.
- Resume the most recent Codex CLI, GitHub Copilot CLI, Gemini CLI or OpenCode session in
  each terminal's directory.
- Keep the original launch flags when resuming; drop earlier resume targets and prompts.
- Commands to restore by hand and to show the saved snapshot.
- Settings for auto-restore, poll interval, per-agent executables and shell-ready timeout.
