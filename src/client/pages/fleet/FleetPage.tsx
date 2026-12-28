import { FleetCharts } from '@/features/fleet-charts/FleetCharts';
import { StatCards } from '@/features/stat-cards/StatCards';
import { VolumesTable } from '@/features/volumes-table/VolumesTable';

/** Composes the features. The last one takes the height the others leave. */
export function FleetPage() {
  return (
    <div className="flex min-h-full flex-col gap-6 p-6">
      <StatCards />
      <FleetCharts />
      {/* Nothing opens until the drawer exists. */}
      <VolumesTable onOpenVolume={() => {}} />
    </div>
  );
}
