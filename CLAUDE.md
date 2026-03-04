# CLAUDE.md

This file provides guidance for AI assistants (Claude Code and similar tools) working in this repository.

## Repository Overview

**Learning-Claud-Code** is a sandbox/practice repository for experimenting with Claude Code — Anthropic's official CLI for Claude. It is a clean-slate environment intended for:

- Exploring Claude Code features and workflows
- Testing AI-assisted development patterns
- Learning best practices for working with Claude as a coding assistant
- Prototyping small projects or scripts

The repository currently contains no application source code — all content is created through experimentation.

## Repository Structure

```
Learning-Claud-Code/
├── CLAUDE.md          # This file — instructions for AI assistants
└── README.md          # Human-facing project description
```

As experiments are added, the structure may grow. Always check for new directories or files before assuming the layout above is current.

## Git Workflow

### Branch Naming

- Feature branches created by Claude follow the pattern: `claude/<description>-<session-id>`
- The default branch on the remote is `main`
- A local `master` branch may also exist as a legacy alias

### Commits

- Commit signing is **enabled** (SSH key at `/home/claude/.ssh/commit_signing_key.pub`)
- Never skip signing with `--no-gpg-sign` or `--no-verify`
- Write clear, descriptive commit messages focused on *why*, not just *what*
- Prefer creating new commits over amending published ones

### Pushing

Always push with the upstream flag:

```bash
git push -u origin <branch-name>
```

Only push to the branch you are developing on. Never push to `main` or `master` without explicit user permission. If a push fails due to a network error, retry up to 4 times with exponential backoff (2s, 4s, 8s, 16s).

## Development Conventions

Because this is a learning/experimental repo, conventions will evolve as projects are added. Defaults to follow:

### General
- Keep experiments self-contained in their own directory when possible
- Prefer editing existing files over creating new ones unless a new file is clearly needed
- Do not create documentation files unless explicitly requested

### Code Style
- No linter or formatter is configured yet; use language-idiomatic defaults
- When a language or framework is introduced, add its config files and update this document

### Testing
- No test framework is configured yet
- When tests are added, document the test command here

### Dependencies
- No package manager is configured yet
- When one is introduced, add the lockfile to version control and document install/run steps here

## Working with Claude Code

### Key Behaviors to Follow
- Read files before modifying them
- Prefer targeted edits (`Edit` tool) over full rewrites
- Do not add unnecessary comments, docstrings, or type annotations to unchanged code
- Avoid over-engineering: build only what is needed for the current task
- Ask before taking risky or irreversible actions (deleting files, force-pushing, etc.)

### When Adding New Projects/Experiments
1. Create a subdirectory with a descriptive name (e.g., `experiments/my-feature/`)
2. Include a short README or inline comments explaining the purpose
3. Add any relevant run/build instructions to this CLAUDE.md under a new section

## Updating This File

This file should be updated whenever:
- A new language, framework, or tool is introduced
- New linting, formatting, or testing conventions are established
- Build or run commands are added
- The directory structure changes significantly

Keep this file accurate and concise — it is the primary source of truth for AI assistants navigating the repo.
