import { useRef, useState } from 'react';
import { FleetCharts } from '@/features/fleet-charts/FleetCharts';
import { StatCards } from '@/features/stat-cards/StatCards';
import { VolumeDrawer } from '@/features/volume-drawer/VolumeDrawer';
import { VolumesTable, type VolumesTableHandle } from '@/features/volumes-table/VolumesTable';

/** Composes the features. The last one takes the height the others leave. */
export function FleetPage() {
  // Kept after closing, so that the drawer still shows the volume while it slides out.
  const [volumeId, setVolumeId] = useState<string | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const table = useRef<VolumesTableHandle>(null);

  function openVolume(id: string) {
    setVolumeId(id);
    setIsDrawerOpen(true);
  }

  return (
    <div className="flex min-h-full flex-col gap-6 p-6">
      <StatCards />
      <FleetCharts />
      <VolumesTable ref={table} onOpenVolume={openVolume} />
      <VolumeDrawer
        volumeId={volumeId}
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        returnFocus={() => {
          if (volumeId !== null) table.current?.focusVolume(volumeId);
        }}
      />
    </div>
  );
}
