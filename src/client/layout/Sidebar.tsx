import { ChartSpline, CircleHelp, Cloud, Compass, LayoutDashboard, Settings } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Badge } from '../components/base/Badge';
import { NavItem } from './NavItem';

export function Sidebar() {
  const { t } = useTranslation();
  return (
    <div className="row-span-2 flex flex-col overflow-y-auto border-r border-shell bg-page p-3">
      <div className="mb-5 flex h-9 items-center gap-2 px-2">
        <Cloud aria-hidden className="size-7 fill-action text-action" />
        <span className="font-heading text-[22px] font-semibold">{t('app.name')}</span>
      </div>
      <nav aria-label={t('layout.navigation')} className="flex flex-1 flex-col gap-1">
        <NavItem icon={LayoutDashboard} label={t('layout.fleetManager')} isActive />
        <NavItem icon={ChartSpline} label={t('layout.reports')} />
        <NavItem icon={Compass} label={t('layout.exploration')}>
          <Badge tone="blue">{t('layout.beta')}</Badge>
        </NavItem>
        <NavItem icon={Settings} label={t('layout.settings')} />
      </nav>
      <NavItem icon={CircleHelp} label={t('layout.help')} />
    </div>
  );
}
