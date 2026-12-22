# Third-party notice: Claude Code Game Studios

The world-creation agents in `agents/` and the `team-world` skill in `skills/team-world/` are adapted from
**Claude Code Game Studios** (https://github.com/Donchitos/Claude-Code-Game-Studios), MIT License,
Copyright (c) 2026 Donchitos. The adaptation keeps the roles, the level-design and art-bible document
standards and the review order. It removes the generic engine, hook and session-state machinery, and it adds
this repository's rules (AGENTS.md): the lane, a public repository, Black Mountain kept a proposal, respect, truth
in the UI, licensed assets, phone budgets and "done means shown".
Nothing from that project runs here: no hooks, scripts or settings were copied.

MIT License text (from the original):

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
documentation files (the "Software"), to deal in the Software without restriction, including without limitation
the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and
to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of
the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE
WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

# Third-party notice: working skills (22 December 2026)

Instructions only: no hooks, scripts, settings, MCP servers or downloads were copied. AGENTS.md wins over all of them.

| Skills | Source, version and commit | Licence | Changes |
|---|---|---|---|
| `ponytail`, `ponytail-review`, `ponytail-audit`, `ponytail-debt` | https://github.com/DietrichGebert/ponytail 5.4.0 @ `c018488` | MIT, Copyright (c) 2026 DietrichGebert (text above) | AGENTS.md requirements are never cut; hooks, status band and the PR-posting skill left out |
| `humanizer` | https://github.com/blader/humanizer 5.0.2 @ `772ddef` | MIT, Copyright (c) 2025 Siqi Chen (text above) | Truth labels protected; never adds facts |
| `impeccable` | https://github.com/pbakaus/impeccable 4.13.20 @ `e5dff61` | Apache-2.0, Paul Bakaus (`skills/impeccable/LICENSE`) | New short SKILL.md; 8 of its playbooks, with steps that need its downloaded program removed or pointed at `app/scripts` |
