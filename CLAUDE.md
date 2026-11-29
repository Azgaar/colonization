# Notes for AI agents

- The board game is the goal: every rule change must stay convertible to the table, with its conversion label and table wording.
- Rule changes are proposals only; nothing reaches `rules/` unless the designer applies it.
- Balance later: don't start long tuning or lab runs unless asked.
- `packages/web` is strict TypeScript: make the small change asked for, keep tests minimal, don't redesign around it.
- Other sessions edit this repo at the same time: never revert or overwrite changes you didn't make.
- Commit or push only when asked.
- Before saying done, run `pnpm typecheck` and `pnpm test`. Open a browser only for changes the player can see (layout, styles, on-screen text, UI behaviour); skip it, and screenshots, for engine, rules, data, bots, lab, docs and mechanical refactors.
- Random-game checks: `pnpm fuzz 1000` for small changes, `pnpm fuzz 5000` at most for engine changes; more only when asked. 500 games already reach every card and action; 5000 with no failure puts the failure rate under 0.06%.
- Don't show what's already on screen: no repeated counts, headers or subtitles.
- Keep labels plain: no "Bot" in difficulty names, no "…" in menu items.
- Dev-only features (Sandbox, Forecast, Dev menu) appear only in dev mode, switched in Options.
- Open the game with the sound off (Options → Sound), and stop the servers and browsers you started.
