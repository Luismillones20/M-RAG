'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MessageSquare, FileText, LayoutDashboard, LogOut, Shield } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { useLogout, useCurrentUser } from '@/hooks/useAuth';

type NavItem = { href: string; label: string; icon: any; roles: Array<'admin' | 'consultor'> };
const NAV_ITEMS: NavItem[] = [
  { href: '/search', label: 'Consulta', icon: MessageSquare, roles: ['consultor'] },
  { href: '/documents', label: 'Documentos', icon: FileText, roles: ['admin'] },
  { href: '/admin', label: 'Trazabilidad', icon: LayoutDashboard, roles: ['admin'] },
];

function isAdminRole(roleName?: string) {
  const r = (roleName || '').toLowerCase();
  return r === 'admin' || r === 'administrador' || r === 'administrator';
}
function isConsultorRole(roleName?: string) {
  const r = (roleName || '').toLowerCase();
  return ['ceo', 'executive', 'ejecutivo', 'hr', 'hr_manager', 'recursos humanos', 'rrhh', 'employee', 'empleado'].includes(r);
}

export function DashboardSidebar() {
  const pathname = usePathname();
  const logout = useLogout();
  const { data: user } = useCurrentUser();
  const roleName = (user as any)?.roleName || (user as any)?.role_name || '';

  const items = NAV_ITEMS.filter((item) => {
    if (item.roles.includes('admin')) return isAdminRole(roleName);
    if (item.roles.includes('consultor')) return isConsultorRole(roleName);
    return true;
  });

  return (
    <aside className="flex h-screen w-56 shrink-0 flex-col border-r bg-background">
      <div className="px-4 py-5">
        <span className="text-sm font-semibold leading-tight">Enterprise Knowledge Platform</span>
        {roleName ? <p className="mt-1 text-xs text-muted-foreground">Rol: {roleName}</p> : null}
      </div>
      <nav className="flex-1 space-y-1 px-2">
        {items.map(({ href, label, icon: Icon }) => {
          const active = pathname?.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                active
                  ? 'bg-secondary text-secondary-foreground'
                  : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
              )}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t p-2">
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start gap-2 text-muted-foreground"
          onClick={() => logout.mutate()}
          disabled={logout.isPending}
        >
          <LogOut className="h-4 w-4" />
          Cerrar sesión
        </Button>
      </div>
    </aside>
  );
}
