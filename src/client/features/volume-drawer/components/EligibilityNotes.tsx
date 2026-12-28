import { useTranslation } from 'react-i18next';
import type { VolumeDetails } from '@shared/models/volume';
import { Skeleton } from '@/components/base/Skeleton';
import { SKELETON_ROW_COUNT } from '@/features/volume-drawer/consts';

type EligibilityNotesProps = {
  /** Undefined while skeletons should show. */
  notes: VolumeDetails['eligibilityNotes'] | undefined;
};

export function EligibilityNotes({ notes }: EligibilityNotesProps) {
  const { t } = useTranslation();
  return (
    <section>
      <h2 className="mb-3 font-heading text-lg font-medium">{t('volumeDrawer.notes')}</h2>
      {notes === undefined && (
        <div className="flex flex-col gap-2">
          {Array.from({ length: SKELETON_ROW_COUNT }, (_, index) => (
            <Skeleton key={index} className="h-16" />
          ))}
        </div>
      )}
      {notes?.length === 0 && <p>{t('common.notAvailable')}</p>}
      {notes !== undefined && notes.length > 0 && (
        <ul className="flex flex-col gap-2">
          {notes.map(({ title, detail }, index) => (
            // Nothing makes a note unique, and the list only ever changes as a whole.
            <li key={index} className="rounded-control bg-page px-4 py-3 wrap-anywhere">
              <p className="font-medium">{title}</p>
              <p className="text-secondary">{detail}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
