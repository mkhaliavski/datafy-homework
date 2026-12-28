import { StatCards } from '@/features/stat-cards/StatCards';

/** Composes the features. Each one renders inside the white content panel. */
export function FleetPage() {
  return (
    <div className="flex flex-col gap-6 p-6">
      <StatCards />
    </div>
  );
}
