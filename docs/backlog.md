# Remaining technical backlog

Phases 0–3 are implemented. The connected temple, 35-stage campaign, ending,
deliveries, shops, and room-specific services are playable with placeholder visuals.

Phase 3.5 includes fixed opening order, typed combat commands and events, shared
combat calculations, a playable skill tree with Mentor refunds, automatic stat
growth, limited-use techniques, Quick Draught, and Retry prepared.

- Finalize the remaining placeholder tree nodes, including central Life and Qi
  recovery, stat nodes between techniques, and outer nodes with drawbacks. Add
  text search and filters, and review the classes' starting stats.
- Expand authored mini-quests and make repeatable deliveries the fallback.
- `SliceScene.ts` still holds input wiring and the command handler (about 800
  lines); split those further if they keep growing.
- Add a short authored onboarding sequence and polish Human stages 1–5 after the
  initial move set is approved. Do not expand or simulate balance before then.
- Phase 4: CrazyGames adapter/SDK, current requirements verification, platform
  persistence, asset budgets, preview testing, submission materials, and release.
  Keep local play independent of the SDK.
- Human playtesting: difficulty, resource pacing, class/build diversity, shop value,
  and whether the Training Ward and mini-quests give stuck players enough catch-up now
  that Human stages cannot be replayed. Automated balance simulations are removed
  while mechanics remain in flux.
- Validate physical touch devices, Firefox, and WebKit; existing browser checks
  cover one Chromium flow: emulated touch combat on a phone layout. Keyboard play,
  class selection, and save/continue are no longer browser-tested.
- Replace remaining geometric visuals; expand loading/failure handling, settings
  and optimization as assets arrive. Basic return transitions, animation cleanup
  and gesture-gated combat/room audio are implemented.
- Enemy summoning mid-fight (the Rift Shade's second shade), deferred from
  `docs/enemy-design.md`; needs enemy slots, turn order and layout for a new arrival.
- Optional content expansion: armor and more shield items, richer NPC stories,
  more individually authored enemy patterns, and additional item milestones.
- Autosave fires after returning from won encounters or collecting training EXP. Decide whether purchases,
  deliveries and respecs should trigger it too.

## Found by the dev tools (2026-11-19)

- **Startup loads all room art:** every room's images (27 files, about 25 MB) load
  before the game starts. Load each room's art when it is first entered, with the
  next rooms in the background.
- **Phone fights:** with three enemies, their intent labels above the battlefield
  overlap at 390 px wide (`npm run shots -- fights --phone`).
- **Execution:** the simulator's Warrior one-shots the Grandmaster at level 21
  (Execution rank 3 deals about 300 against 293 Life; `npm run sim -- human-20`).
