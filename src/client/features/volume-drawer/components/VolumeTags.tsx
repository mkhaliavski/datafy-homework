import { useTranslation } from 'react-i18next';
import type { VolumeDetails } from '@shared/models/volume';
import { Badge } from '@/components/base/Badge';
import { Skeleton } from '@/components/base/Skeleton';
import { formatNumber } from '@/libs/format/format';
import { SKELETON_ROW_COUNT } from '@/features/volume-drawer/consts';
import { DetailRow } from './DetailRow';

type VolumeTagsProps = {
  /** Undefined while skeletons should show. */
  tags: VolumeDetails['tags'] | undefined;
};

export function VolumeTags({ tags }: VolumeTagsProps) {
  const { t } = useTranslation();
  return (
    <section>
      <div className="mb-1 flex items-center gap-2">
        <h2 className="font-heading text-lg font-medium">{t('volumeDrawer.tags')}</h2>
        {tags !== undefined && <Badge tone="grey">{formatNumber(tags.length)}</Badge>}
      </div>
      {tags === undefined &&
        Array.from({ length: SKELETON_ROW_COUNT }, (_, index) => (
          <div key={index} className="border-b border-divider py-2.5 last:border-b-0">
            <Skeleton className="h-5" />
          </div>
        ))}
      {tags?.length === 0 && <p className="mt-3">{t('common.notAvailable')}</p>}
      {tags !== undefined && tags.length > 0 && (
        <dl>
          {tags.map(({ key, value }) => (
            <DetailRow key={key} label={key}>
              {value}
            </DetailRow>
          ))}
        </dl>
      )}
    </section>
  );
}
