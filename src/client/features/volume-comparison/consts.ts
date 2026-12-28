import type { VolumeField } from '@/components/domain/volumeFields';

/** In screen order: can Datafy act, unused capacity, paid performance, is it in use, context. */
export const COMPARED_FIELDS: readonly VolumeField[] = [
  'eligibility',
  'autoscaleStatus',
  'currentSize',
  'used',
  'utilization',
  'volumeType',
  'iops',
  'throughput',
  'state',
  'lastAttached',
  'region',
  'reviewStatus',
];

/** The label column, then the volumes. In a narrow window a label takes a line of its own. */
export const ROW_LAYOUT =
  'grid grid-cols-[168px_minmax(0,1fr)_minmax(0,1fr)] gap-x-4 px-6 max-sm:grid-cols-2 max-sm:px-4';
