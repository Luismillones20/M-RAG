'use client';

// DEMO-ONLY UTILITY — not part of the real auth flow.
//
// Switching "role" here does a real login against seeded demo accounts
// (see db/seed_demo.sql), so the JWT's role_id genuinely changes and the
// RBAC filter in search.service.ts is exercised live — this is not a
// cosmetic UI toggle that fakes permission changes client-side.
import { useTransition } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { Users } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { apiClient } from '@/lib/api-client';
import { useToast } from '@/hooks/use-toast';
import { useCurrentUser } from '@/hooks/useAuth';

const DEMO_COMPANY_ID = '4a3e717e-fefc-4535-ac28-28f516f41154';

const DEMO_ACCOUNTS = [
  { label: 'Administrador', email: 'demo-admin@acme.test' },
  { label: 'CEO', email: 'demo-ceo@acme.test' },
  { label: 'RRHH', email: 'demo-hr@acme.test' },
  { label: 'Empleado', email: 'demo-employee@acme.test' },
] as const;

const DEMO_PASSWORD = 'demo1234';
const LABEL_BY_EMAIL: Record<string, string> = Object.fromEntries(
  DEMO_ACCOUNTS.map((a) => [a.email, a.label]),
);

export function DemoRoleSwitcher() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  // Reflects the ACTUAL session role (from /auth/me), not local UI state — a
  // page reload must not silently show a stale label while the real cookie
  // still carries whichever role was last switched to.
  const { data: currentUser } = useCurrentUser();
  const current = currentUser ? LABEL_BY_EMAIL[currentUser.email] ?? currentUser.email : '...';
  const [isPending, startTransition] = useTransition();

  async function switchTo(account: (typeof DEMO_ACCOUNTS)[number]) {
    try {
      await apiClient.post('/auth/login', {
        email: account.email,
        password: DEMO_PASSWORD,
        company_id: DEMO_COMPANY_ID,
      });
      // Clear cached data from previous role (documents/history/etc.) to avoid leaking stale view.
      await queryClient.clear();
      await queryClient.invalidateQueries({ queryKey: ['auth-me'] });
      toast({ title: `Viendo como: ${account.label}`, description: 'Los resultados de búsqueda ahora reflejan este rol.' });
      const target = ['admin', 'administrador', 'administrator'].includes(account.label.toLowerCase()) || account.email.includes('admin')
        ? '/documents'
        : '/search';
      startTransition(() => {
        router.push(target);
        router.refresh();
      });
    } catch {
      toast({
        title: 'No se pudo cambiar de rol',
        description: 'Verifica que db/seed_demo.sql se haya ejecutado.',
        variant: 'destructive',
      });
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" disabled={isPending} className="gap-2">
          <Users className="h-4 w-4" />
          Viendo como: {current}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Demo — cambiar rol (RBAC en vivo)</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {DEMO_ACCOUNTS.map((account) => (
          <DropdownMenuItem key={account.email} onClick={() => switchTo(account)}>
            {account.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
