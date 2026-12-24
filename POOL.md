# Paw Pool

A soccer-ball pool table on the Recreation Hall's blue activity floor (Deck 16), with a kick game played at it. The idea came from tester feedback. Jay named it and set the stages on 2026-10-24.

## Stages

- **Stage 1, the table (built):** a low-railed pool table on the ground that fills the activity floor, with six pockets and 16 numbered soccer-pattern balls racked. It stays inside the carpet, so the hall's walkways around it don't change, and it is solid to walk into. The look is our own.
- **Stage 2, 1-player practice (built):** a full-window overlay game like Alien Cat Invasion, opened with E at the table.
  - A top-down view of the table. Cosmo's leg winds up to kick the cue ball, instead of a cue.
  - A white aim line to where the cue ball will hit, then hold to kick: a power bar rises and falls, and letting go kicks.
  - Pot any ball in any order, against the clock. A result screen shows the clear time.
  - Mouse, touch and gamepad.
- **Leaderboard (built):** fastest 1-player clear times, signed-in (verified Discord) players only. It is a second board in Invasion's store on the live server, not a new store. The server times the game and refuses impossibly fast clears.
- **Stage 3, 2-player 8-ball (built):** two players on the same computer, taking turns, with the usual rules and a winner screen. Chosen on the title next to practice. Online 2-player against another visitor is parked.

Groundwork, not one of those stages: a computer opponent for 8-ball at three levels. Its play is built and checked, but nobody can choose it on the title yet. That needs `game.js`, a signed source, and a name from Jay.

## As built

| Piece | Where | What |
|---|---|---|
| Rules | `src/walk/pool/rules.js` | Plain state and a fixed 240 Hz step, no drawing: the rack, the kick, rolling, balls meeting, cushions that open at each pocket's mouth, pockets, the cue ball coming back to the head spot after it drops, the clock, and the aim line's first contact |
| Table | `src/walk/pool/table.js` and its `.authoring`, `.prepared` and `.public` copies, `src/walk/pool/display-rack.js` | The 3D table, built in the walk only (the ship's models and exports are unchanged). It finds the hall's `Activity_floor` and sits on it. The playing area is 14 × 8 m inside 0.45 m rails, 0.45 m high, too high to step over. Turf with pitch markings (halfway line, centre circle, spots), navy rails with bronze inlays, six pockets with bronze rims, and the balls racked from the rules' own rack |
| 8-ball | `src/walk/pool/eightball.js` | Plain state, no drawing: judges each 2-player shot once the balls stop (see "8-ball rules"), ball in hand, whose turn, the winner |
| Computer opponent | `src/walk/pool/bot.js` | Plain state, no drawing or clock: what the computer would do on its turn, at three levels (see "The computer opponent"). No page file uses it yet |
| Screen | `src/walk/pool/game.js` | The overlay: title (practice or 8-ball), play and result screens, 8-ball's player cards, turn banner and winner screen, the table from above (it stands up the long way on a tall screen), the aim line and ghost ball, Cosmo's leg, the power bar, the clock and the fifteen balls. Keys, mouse, touch and gamepad |
| Sound | `src/walk/pool/sound.js` | Synthesized kick, clicks (higher and louder for harder hits), cushion, pocket, foul and fanfare. It follows the walk's Sound toggle. `turn`, `groups`, `win` and `lose` are there for the screen to use, and it doesn't yet: a finished 8-ball match still plays the cleared table's fanfare, won or lost. Every cushion and every pot sounds alike, because `rules.js` doesn't say how hard they were |
| Walk | `src/walk/main.js` and its three copies | E within 1.4 m of the table offers "Play Paw Pool", and so does the Paw Pool cabinet in the Deck 17 arcade (`src/walk/arcade.js`). The walk stands still behind the game, and others see "· playing" under the name (the pose's existing playing flag) |
| Leaderboard | `server/live-core.mjs` and its three copies, `src/walk/net/live.js` | Invasion's `play`, `score` and `board` messages with `game: 'pool'`. One fastest clear per verified player, kept in `leo-live-scores.json` beside Invasion's scores as entries marked `game: 'pool'` |
| Checks | `scripts/check-pool.mjs` (in `npm run check` and each fast deploy's quick checks) | The rules and a bot clearing whole racks; each 8-ball rule on a shot set up by hand; first kicks that open nothing; ball in hand; the computer playing whole matches at every level; the sounds on a stand-in audio device. Plain Node, about ten seconds |
| Server check | `scripts/check-live-spatial-v2.mjs` (run by hand, or through `scripts/check-live.mjs`) | The server's pool board: who may play, the 20 s floor, a rack that outlives a dropped link. It starts a build |

## Controls

On the title, click or tap a game, or pick one with ← → and rack it with Space (1 and 2 rack one directly). After a game, Space or a click plays again and M (or the MENU button, or Y on a gamepad) goes back to the title.

- **Mouse:** point to aim. Hold the button to kick and let go at the power you want.
- **Keys:** ← → (or A, D) turn the aim, and Shift turns it finer. Hold Space or Enter to kick. Esc returns to Leo.
- **Touch:** drag on the table to aim, then hold the KICK button.
- **Gamepad:** the left stick points the aim, the right stick or the d-pad turns it finely, and holding A kicks.
- **Ball in hand (8-ball):** drag the cue ball with the mouse or a finger, or move it with W A S D (then only the arrows turn the aim) or the d-pad. Then aim and kick as usual.

## 8-ball rules

Two players take turns on one computer. Player 1 breaks the first rack, and the break alternates with each rematch. Nothing goes on the leaderboard.

- **The break:** the breaker has ball in hand behind the head string (the dashed line). A ball potted on the break lets the breaker carry on, and the table stays open. The 8 potted on the break comes back to the foot spot.
- **A first kick that opens nothing** is a foul, and it doesn't count as the break. Either it strikes no ball, or it strikes the rack but pots nothing and sends no ball to a cushion. The other player then breaks a full rack from behind the head string: the balls are set back if they were touched, and the cue ball returns to the head spot. The same holds if the cue ball also dropped. The balls jump back in one frame for now. From the head spot, straight at the rack, a break at half power was always such a foul in the check, and one at 80% or more never was.
- **Groups:** the first player to pot a ball cleanly after the break takes that ball's group (solids 1-7 or stripes 9-15), by the first ball down if both kinds drop. Until then, on an open table, any ball but the 8 may be struck first.
- **Turns:** a player carries on after potting one of their own without a foul. Otherwise the turn passes.
- **Fouls:** the cue ball dropping, striking no ball, striking first a ball that isn't yours (the 8 once your group is down), or nothing dropping and no ball reaching a cushion after the cue ball meets one. The other player then has ball in hand anywhere (behind the head string after a scratch on the break, or a first kick that opened nothing). Balls potted on a foul stay down.
- **The 8:** with your whole group down, pot the 8 cleanly to win. Potting it early, on the same kick as your last ball, with the cue ball or on a foul loses the game.
- **Kept simple:** no called pockets (any pocket counts, the 8 too), and one ball reaching a cushion is enough for a break.

The screen helps: a ring in the player's colour marks each ball they may strike first, the ghost ball turns orange when the shot as aimed would strike the wrong ball first, and a banner says who breaks, each foul, the groups and whose turn it is. The winner screen shows who won and how, and each player's group, kicks and fouls.

## The computer opponent

`createBot(level, seed).choose(match)` answers with a turn: where to put the cue ball if it has ball in hand (`cue`), the `angle` and `power` of the kick, and how many seconds to seem to `think` first. It changes nothing in the match, so the screen can wait, then call `place` and `kick`. All its chance comes from the seed, so the same seed plays the same match again.

- **Potting:** it looks for every straight pot it may take and picks the one that forgives the most error. With none, it strikes one of its balls as full as it can, and if they are all hidden it looks for a way off the cushions.
- **Ball in hand:** it puts the cue ball straight behind a ball it can pot.
- **The break:** always hard. In the check's 240 matches it never left the rack closed.
- **The levels** are mostly how steady the hand is. Hard also plays its best three shots out in its head, each at two strengths, and takes the one that ends best, so it sees most fouls coming.

| Level | Aim strays by (standard deviation) | Pots, of all its kicks after the break | Wins |
|---|---|---|---|
| Easy | 0.034 rad (1.9°) | 32% | 9 of 100 against normal |
| Normal | 0.01 rad (0.6°) | 43-45% | 91 of 100 against easy, 8 of 100 against hard |
| Hard | 0.004 rad (0.2°) | 62% | 92 of 100 against normal |

The figures are from the check's seeded matches, computer against computer. They still foul, on about 8%, 6-8% and 3% of kicks, because the hand strays. Nobody has played against it yet, so whether easy is beatable for a newcomer isn't known. Hard tests its shots with the real rules, so it isn't misled by the aim line, which is a few degrees off on hard, angled kicks. If the ball physics changes, run the check again and look at these figures.

Choosing runs on the page's main thread. For hard it took 3 ms as a rule and 33 ms at worst on a fast PC, and a phone will be several times slower, so call `choose` while the balls are still.

## The clock and the board

- The clock starts when the rack appears and stops when the last ball drops. A dropped cue ball comes back to the head spot at no cost in practice.
- The server starts its own clock at the same moment. It keeps the page's time when the two agree, but never more than 3 s under its own. It refuses a clear under 20 s by either clock (`src/walk/pool/limits.js`).
- The check's bot shoots the instant the balls stop and clears a rack in 36–48 s, so 20 s is far past any player. As with Invasion, the times come from the player's browser, so a determined cheater can't be stopped entirely.
- Guests can play and see the board, and are told to sign in to post a time.

## Release

- **The page alone:** `eightball.js`, `bot.js` and `sound.js` run only in the page, so a change to them needs the usual page build and deploy, and no server restart.
- **The server first:** `rules.js` is part of the fingerprint the page and Leo live compare when they connect (`scripts/live-layout-identity.mjs`), so any edit to it, even a comment, needs the server updated and restarted (the `LeoLive` scheduled task on the PC that hosts Leo live) before the page ships.
- **The server alone:** `limits.js` is read by the server and the checks, not the page. A change to it takes effect when the server restarts.
- **Signed sources:** `game.js`, `rules.js`, `display-rack.js` and the four `table*.js` are listed in `src/plan/ownership.json`. A change to one needs `node scripts/check-anchors.mjs --write`, and such pull requests merge one at a time.
