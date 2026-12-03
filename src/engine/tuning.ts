import type { Height, TravelHeight } from '../types/game';

/**
 * Numbers owned by docs/features/reach-and-stretch and docs/features/inventory.
 * Lengths are design pixels at depth scale 1.0 on the 1920×1080 canvas.
 */
export const DESIGN_WIDTH = 1920;
export const DESIGN_HEIGHT = 1080;

export const BODY_HEIGHT: Readonly<Record<Height, number>> = { short: 130, normal: 220, tall: 330 };
export const SHOULDER_HEIGHT: Readonly<Record<Height, number>> = { short: 70, normal: 150, tall: 290 };
export const ARM_LENGTH = 110;
export const STAND_TOLERANCE = 24;
export const WALK_SPEED: Readonly<Record<TravelHeight, number>> = { normal: 260, short: 115 };
export const STRETCH_STEP_MS = 350;
export const DRAG_THRESHOLD = 40;
export const DOUBLE_CLICK_MS = 350;
export const DEPTH_SCALE_FRONT = 1.0;
export const DEPTH_SCALE_BACK = 0.72;
export const MISSES_BEFORE_BUBBLE = 2;

export const VALVE_SETTLE_MS = 600;
export const VALVE_TARGET = [1, 2, 2] as const;

export const INVENTORY_SLOTS = 8;
export const BAR_REVEAL_BAND = 90;
export const BAR_HIDE_DELAY_MS = 2500;
export const BAR_SLIDE_MS = 250;
export const STOW_MS = 900;
export const FLY_TO_BAR_MS = 500;
export const SPRING_BACK_MS = 200;
