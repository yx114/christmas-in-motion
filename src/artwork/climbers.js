import { ENTRANCE_END, SPIRAL_TURNS } from "./targets.js";

// Timing of the glowing balls that climb the spiral to the star.
// Ball 0 is the snow crystal that falls, lands and builds the tree.
// After it, a new ball starts every few seconds, for ever (skipped while the
// tree is scattered). Every ball turns around the tree at the same speed and
// starts exactly TURNS_APART turns behind the one before, so the balls always
// sit one above another in a straight line up the tree.
export const CLIMB = {
  FIRST_LAUNCH: 1.05,               // when ball 0 starts climbing
  SECONDS: ENTRANCE_END - 1.05,     // time from the base to the star
  TURNS_APART: 2,                   // spiral turns between one ball and the next
};

// Seconds between one ball and the next (2 turns = 2.5 seconds).
export const BALL_GAP = CLIMB.SECONDS / SPIRAL_TURNS * CLIMB.TURNS_APART;

// When ball number `index` starts climbing (index 0 = the snow crystal).
export function launchTime(index) {
  return CLIMB.FIRST_LAUNCH + index * BALL_GAP;
}
