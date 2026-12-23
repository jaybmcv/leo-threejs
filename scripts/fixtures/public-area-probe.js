// What scripts/check-public-area.mjs measures the public-area rule against, bundled with the selected layout.
import layout from '../../src/plan/selected-layout.js';
import * as area from '../../src/walk/public-area.js';
import {desktopLanding} from '../../src/walk/desktop-landing.js';
export {activateDesktopClubhouse} from '../../src/plan/clubhouse-passage.js';
export const desktop=desktopLanding(area),shared=area;
import {toWorld} from '../../src/plan/rooms.js';
import {VAULT_PLAN,VAULT_LIFT} from '../../src/walk/vault.js';
import {LIFTS} from '../../src/walk/lifts.js';
import {MAZE_ROOM,MAZE_START,MAZE_BUTTON} from '../../src/walk/maze/layout.js';
import {PANEL} from '../../src/walk/net/panel-rules.js';
import {SWIM,swimWorld} from '../../src/walk/aquarium-treasure/layout.js';
export {CLUBHOUSE_SHAFT} from '../../src/v2/vault-lift-fit.js';
export {layout,toWorld,VAULT_PLAN,VAULT_LIFT,LIFTS,MAZE_ROOM,MAZE_START,MAZE_BUTTON,PANEL,SWIM,swimWorld};
