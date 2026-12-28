/** In screen order. The first column stays in place, after the checkboxes in compare mode. */
export const COLUMNS = [
  'volume',
  'instanceId',
  'currentSize',
  'utilization',
  'eligibility',
  'autoscaleStatus',
  'reviewStatus',
] as const;

/** The design's shares of the table's width, in percent. */
export const COLUMN_SHARES: Record<(typeof COLUMNS)[number], number> = {
  volume: 24,
  instanceId: 15,
  currentSize: 11,
  utilization: 10,
  eligibility: 13,
  autoscaleStatus: 15,
  reviewStatus: 12,
};

/** In pixels. */
export const CHECKBOX_COLUMN_WIDTH = 44;

/** How many volumes a comparison takes. */
export const COMPARED_VOLUMES = 2;

export const ROW_MIN_HEIGHT = 58;

/** A list up to this long is always shown whole; only a longer one scrolls inside the table. */
export const SHORT_LIST_MAX_ROWS = 6;

/** Room for the header, six rows and the footer. With less space left, the page scrolls. */
export const LONG_LIST_MIN_SPACE = 450;

export const SKELETON_ROW_COUNT = 5;
