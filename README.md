# Sinjid-inspired browser RPG

Phases 0–3 are playable with simple, replaceable visuals. See [the TDD](tdd.md),
[implemented rules](docs/technical-design.md), and [remaining work](docs/backlog.md).
Recent design principles are summarized in [Game design](gamedesign.md).

Player-facing copy preferences are tracked in [Writing style](docs/writing-style.md).

Use Node 22.13+ and npm 10.9+:

```sh
npm ci
npm run dev
```

To edit the shared skill tree and skill numbers, run `npm run editor` (or open
`/editor.html` on the dev server). Saving writes `src/content/data/*.json`, and open
game tabs reload with the change. See
[Content editor](docs/technical-design.md#content-editor).

Every development tool (balance simulator, jump links, screenshots, rig
workshop, editor) is listed in [docs/tools.md](docs/tools.md).

Choose a class and travel up to Provision Hall, then left to Human Gateway.
Open **Encounters / Training** at a portal or in the Training Yard. You earn your
first Skill Point at level 2. Open **Skill Tree** from the glowing HUD portrait or the ☰ menu
to unlock connected nodes and techniques. Stats grow automatically as you level
up. **Character** shows your stats and offers a respec preview at the upstairs
Mentor. Choose a target and use a learned action. Basic Attack restores 10
Qi after resolving. Tab/Enter activates controls, keys 1–9 select skills, and
Escape closes menus or pauses. E interacts with a nearby object; otherwise it
enters a nearby doorway when its approach hint appears, if unlocked.
Hiding the tab or minimising pauses until explicitly resumed; clicking outside the window does not.

Each class starts with one draught of its own. Draughts you buy are kept; you carry two at a time and swap them at the seller. Bottles refill after gate fights;
training does not refill them. Quick Draught lets the first drink in each fight
keep your turn. After a gate defeat, **Retry prepared** restores your entry
resources and supplies without charging Energy again. The Keeper restores Life
and Qi. Food restores Energy. Save at the meditating monk. The game also autosaves to one
separate slot after each won encounter. Saves from older builds are not
converted; the next save replaces them.

```sh
npx playwright install chromium
npm run check
```

The check runs types, lint, formatting, unit tests, production build, and browser
flows. It performs one typecheck and one production bundle; Playwright reuses that
bundle with one browser worker. Use `npm run check:docs` for Markdown-only changes.
`npm run test:e2e` remains standalone and builds before testing. Combat tuning is
provisional. CrazyGames integration is the next phase.

The Map follows `layout.png`. Clear 20 Human stages to unlock the ending below
Entry and the optional Dark Rift; Monster has 10 optional stages and Rift has 5.
Journey tracks clears and deliveries. Clicking a room service approaches it.

The Keeper at Entry fully restores Life and Qi for 5 gold, with the fee
waived if you have less. The meditating monk only saves progress. The upstairs Mentor handles
respecs. Weapon shops occupy the merchant, advanced, and Rift rooms. Take merchant
parcels to the Library for 35 gold each. Saves include room, campaign, delivery
and shared-tree progress.

Wuxia theme: Warrior (red), Cultivator (icy blue-white), Windstep (yellow),
and Wanderer (jade), displayed in that order. Portraits use rough, bold brushwork
and distinct action poses with averted gazes. UI terminology uses Qi; internal
resource/class keys remain stable for save compatibility.
