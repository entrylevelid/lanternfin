// Shared constants: the logical canvas, the water line, the depth scale and the day's clock.
// Everything is drawn in a fixed 1280 x 720 logical space that the canvas scales to fit.

export const VIEW = { width: 1280, height: 720 };

/** The y of the calm water surface in the side-on cross-section. */
export const WATER_Y = 340;
/** The far shore meets the water here; between it and WATER_Y lies the reflective far water. */
export const HORIZON_Y = 304;
/** Pixels per metre of depth below the surface. */
export const PX_PER_M = 42;

/** Fixed simulation step, seconds. */
export const STEP = 1 / 60;

/** The fishing day runs from 05:00 to midnight, in minutes after midnight. */
export const DAY_START_MIN = 5 * 60;
export const DAY_END_MIN = 24 * 60;
/** Game minutes that pass for every real second of fishing. */
export const GAME_MINUTES_PER_SECOND = 2;
/** Minutes a walk or row to another spot takes. */
export const TRAVEL_MINUTES = 40;

export const START_MONEY = 20;
export const SAVE_KEY = 'lanternfin-hollow-lake-v1';

/** Float depth limits and step, metres. */
export const FLOAT_MIN_M = 0.4;
export const FLOAT_STEP_M = 0.2;

export const FONT_UI = '"Trebuchet MS", "DejaVu Sans", "Segoe UI", sans-serif';
export const FONT_TITLE = 'Georgia, "DejaVu Serif", "Times New Roman", serif';
