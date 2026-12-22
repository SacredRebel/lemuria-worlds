---
name: impeccable
description: "Refine the app's screens, menus, panels and HUD: polish, audit, adapt to phones, clarify wording, harden states, first-run flows, UI speed. Use for 'polish this screen', 'check accessibility', 'fix it on mobile', 'improve the empty state'. Not for 3D models or world art."
argument-hint: "[polish|audit|adapt|clarify|harden|onboard|optimize] [screen or component]"
license: Apache-2.0
---
<!-- Adapted from Impeccable 4.13.20 (Apache-2.0, Paul Bakaus), modified; see .claude/THIRD-PARTY.md. AGENTS.md wins over anything here. -->
# Impeccable (Lemuria Worlds edition)

Refine the interface that exists. Keep its look, behaviour, copy and routes unless the owner asked for a redesign.

1. Read the screen's code, its neighbours and the tokens in `app/src/theme` and `app/tailwind.config.ts`.
2. Load one playbook from the table. If two fit, ask once.
3. Read [reference/craft-floor.md](reference/craft-floor.md) before any UI edit.
4. Check the rendered result at 390 px and at desktop width, and put the screenshots in the PR.

| Command | Playbook |
|---|---|
| `polish` | [Final quality pass before shipping](reference/polish.md) |
| `audit` | [Accessibility, performance and responsive report; changes nothing](reference/audit.md) |
| `adapt` | [Phones, tablets and other sizes](reference/adapt.md) |
| `clarify` | [Labels, messages and errors](reference/clarify.md) |
| `harden` | [Error, empty and edge cases](reference/harden.md) |
| `onboard` | [First-run flows and empty states](reference/onboard.md) |
| `optimize` | [UI speed](reference/optimize.md) |

## Repository rules that win over the playbooks

- Pictures are Quanta `.q2` files. Never add PNG, JPEG or WebP, whatever a playbook suggests.
- Keep every truth label: proposal, not surveyed, Demo, practice only. Never shorten one away.
- No new dependency, font or service because a playbook mentions it.
- The 3D view leads and the HUD stays out of its way.
