/** In screen order. The first column stays in place. */
export const COLUMNS = [
  'volume',
  'instanceId',
  'currentSize',
  'utilization',
  'eligibility',
  'autoscaleStatus',
  'reviewStatus',
] as const;

export const ROW_MIN_HEIGHT = 58;

/** Room for the header, a whole row and the footer. With less space left, the page scrolls. */
export const TABLE_MIN_SPACE = 200;

export const SKELETON_ROW_COUNT = 10;
