import { ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export function TopBar() {
  const { t } = useTranslation();
  return (
    <header className="flex items-center justify-between border-b border-shell bg-surface px-6">
      <h1 className="font-heading text-lg font-medium">{t('layout.fleetManager')}</h1>
      <button
        type="button"
        data-decorative
        className="flex h-9 max-w-60 items-center gap-2 rounded-full bg-badge-grey-fill pr-3 pl-1 font-medium"
      >
        <span
          aria-hidden
          className="flex size-7 shrink-0 items-center justify-center rounded-full bg-success text-xs text-surface"
        >
          {t('layout.accountInitials')}
        </span>
        <span className="truncate">{t('layout.account')}</span>
        <ChevronDown aria-hidden className="size-4 shrink-0" />
      </button>
    </header>
  );
}
