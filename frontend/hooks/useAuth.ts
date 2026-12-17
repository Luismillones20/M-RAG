'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { apiClient } from '@/lib/api-client';
import type { LoginRequest, AuthResponse } from '@/lib/types';

export type CurrentUser = {
  userId: string;
  email: string;
  companyId: string;
  roleId: string;
  roleName?: string;
};

export function useCurrentUser() {
  return useQuery({
    queryKey: ['auth-me'],
    queryFn: () => apiClient.get<{ user: CurrentUser }>('/auth/me').then((res) => res.user),
    staleTime: Infinity,
    retry: false,
  });
}

export function useLogin() {
  const router = useRouter();
  return useMutation({
    mutationFn: (payload: LoginRequest) => {
      console.log('[useLogin] Logging in with:', { email: payload.email, company_id: payload.company_id });
      return apiClient.post<AuthResponse>('/auth/login', payload);
    },
    onSuccess: (data) => {
      console.log('[useLogin] Login successful, redirecting to /search');
      router.push('/search');
      router.refresh();
    },
    onError: (error) => {
      console.error('[useLogin] Login failed:', error);
    },
  });
}

export function useLogout() {
  const router = useRouter();
  return useMutation({
    mutationFn: () => apiClient.post('/auth/logout'),
    onSuccess: () => {
      router.push('/login');
      router.refresh();
    },
  });
}
