import { useTranslation } from 'react-i18next';
import { Button } from '../components/base/Button';

/** Replaces the whole page when something crashes outside every area's own error boundary. */
export function AppCrash() {
  const { t } = useTranslation();
  return (
    <main role="alert" className="flex h-screen flex-col items-center justify-center gap-3">
      <h1 className="font-heading text-[22px] font-semibold">{t('app.crash.title')}</h1>
      <p className="text-secondary">{t('app.crash.text')}</p>
      <Button onClick={() => window.location.reload()}>{t('app.crash.reload')}</Button>
    </main>
  );
}
