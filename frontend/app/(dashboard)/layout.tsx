import { redirect } from 'next/navigation';
import { isAuthenticated } from '@/lib/auth';
import { DashboardSidebar } from '@/components/DashboardSidebar';
import { DemoRoleSwitcher } from '@/components/DemoRoleSwitcher';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  if (!(await isAuthenticated())) {
    redirect('/login');
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <DashboardSidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex h-14 shrink-0 items-center justify-end border-b px-6">
          <DemoRoleSwitcher />
        </header>
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  );
}
