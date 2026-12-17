'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { useLogin } from '@/hooks/useAuth';
import { ApiError } from '@/lib/api-client';

export default function LoginPage() {
  const [email, setEmail] = useState('demo-employee@acme.test');
  const [password, setPassword] = useState('demo1234');
  const [companyId, setCompanyId] = useState('4a3e717e-fefc-4535-ac28-28f516f41154');
  const login = useLogin();
  // NOTE: All inputs below are React controlled components (value + onChange).
  // Browser automation tools must simulate real typing to trigger onChange events.

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    login.mutate({ email, password, company_id: companyId });
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Enterprise Knowledge Platform</CardTitle>
          <CardDescription>Inicia sesión para consultar la documentación interna.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="company_id">Company ID</Label>
              <Input
                id="company_id"
                value={companyId}
                onChange={(e) => setCompanyId(e.target.value)}
                placeholder="4a3e717e-fefc-4535-ac28-28f516f41154"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="demo-employee@acme.test"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Contraseña</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            {login.isError && (
              <p className="text-sm text-destructive">
                {login.error instanceof ApiError ? login.error.message : 'Error al iniciar sesión.'}
              </p>
            )}
            <Button type="submit" className="w-full" disabled={login.isPending}>
              {login.isPending ? 'Ingresando...' : 'Ingresar'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
