import { NeedsReviewCard } from './components/NeedsReviewCard';
import { TotalVolumesCard } from './components/TotalVolumesCard';

export function StatCards() {
  return (
    <div className="grid grid-cols-[repeat(2,minmax(0,320px))] gap-6">
      <TotalVolumesCard />
      <NeedsReviewCard />
    </div>
  );
}
