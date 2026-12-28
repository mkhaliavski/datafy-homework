import { Outlet } from 'react-router';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

export function AppLayout() {
  return (
    <div className="grid h-screen grid-cols-[220px_minmax(0,1fr)] grid-rows-[60px_minmax(0,1fr)]">
      <Sidebar />
      <TopBar />
      <main className="overflow-y-auto bg-surface">
        <Outlet />
      </main>
    </div>
  );
}
