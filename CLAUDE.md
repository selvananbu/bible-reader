# Bible reader: notes for anyone working on this repo

- Monorepo: `packages/core` (shared logic, tests), `apps/mobile` (Expo app), `apps/web` (Next.js site),
  `tools/pipeline` + `content/` (data). `.github/workflows/ci.yml` shows the exact build.
- Don't publish the website or build store apps unless the owner asks; pushing updates the phone preview.
- **Every UI change follows `docs/interaction-guidelines.md`** (overlay taps, the reader always wins over the
  app's own scrolling, reading mode, one tap one meaning, older readers and Tamil). Design reviews and QA
  passes check it; the agents in `.claude/agents/` are set up to.
- Regression scripts: `tests/e2e/` (run against a local build served as ci.yml does).
