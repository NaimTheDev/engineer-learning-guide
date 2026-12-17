# Lab: build a small accountability assistant

An optional lab that sits beside the 52-week curriculum. It teaches the infrastructure behind Claude Skills and proactive assistants: a tool loop, private state, scheduled check-ins, a `SKILL.md`, and tests. Each session takes about 30 minutes, and you write the code yourself.

**Ground rules:** fake data only. Nothing in `lab/` imports `src/lib/firebase.ts` or `src/lib/sync.ts`, deploys anything, or sends real messages.

## Work in the browser (no local VS Code needed)

| Workspace | Link | Best for |
| --- | --- | --- |
| GitHub Codespaces | [Open in Codespaces](https://codespaces.new/NaimTheDev/engineer-learning-guide?quickstart=1) | Every session, including live Claude API calls. A full Linux VM with browser VS Code and a terminal. Uses your free monthly Codespaces hours. |
| StackBlitz | [Open in StackBlitz](https://stackblitz.com/github/NaimTheDev/engineer-learning-guide?file=lab/accountability/README.md) | Quick tries: storage, the scheduler, and tests with a fake model (sessions 2, 3, 5). Node runs inside the browser (WebContainers), so live API calls may be blocked by CORS. If session 1 fails there, use Codespaces. |

Both open the default branch (`main`).

**API key:** run `ant auth login` in the terminal, or set `ANTHROPIC_API_KEY` as a [Codespaces secret](https://github.com/settings/codespaces) or as an env var in your terminal session. Never commit a key, and never put one in the EngineerOS front-end.

## Setup (once)

```bash
npm install
npm install -D @anthropic-ai/sdk
```

Run any lab file with `npx vite-node lab/accountability/<file>.ts`. `vite-node` comes with Vitest, and it resolves the app's `@/` import alias. That lets the lab reuse `getCurrentLesson`, `createInitialState`, `progressReducer` (all in `src/lib/progress.ts`) and `makeLesson` (in `src/test/fixtures.ts`).

## Roadmap

| # | Session | You'll have |
| --- | --- | --- |
| 1 | Chat loop with one read-only tool | `get_next_lesson` returns your next lesson from fake data; the log separates what the model decided from what your code executed |
| 2 | Private progress storage | A git-ignored local JSON file and a `mark_lesson_complete` tool; progress survives a restart |
| 3 | Scheduled check-in | A job that writes reminders to a fake channel (`outbox.jsonl`), with retries and an idempotency key so a reminder is never sent twice |
| 4 | A Claude Skill | A `SKILL.md` for the coaching workflow, how Claude discovers and loads it, and what stays in your backend |
| 5 | Tests | Vitest tests for normal use, a failing tool, and a duplicate reminder job, using a fake model client |

Each session gives one goal, one task, hints before the solution, a way to check it works, and one design tradeoff to explain in your own words.
