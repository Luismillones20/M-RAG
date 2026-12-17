import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import type { Document, Role } from '@/lib/types';

const DOCUMENTS_KEY = ['documents'] as const;
const CONSULTABLE_KEY = ['documents', 'consultable'] as const;
const ROLES_KEY = ['roles'] as const;

export function useDocuments() {
  return useQuery({
    queryKey: DOCUMENTS_KEY,
    queryFn: () => apiClient.get<Document[]>('/documents'),
    // Poll while any document is still being indexed, so the status
    // column (processing/indexed/failed) updates without a manual refresh.
    refetchInterval: (query) => {
      const docs = query.state.data as Document[] | undefined;
      const hasProcessing = docs?.some((d) => d.status === 'processing');
      return hasProcessing ? 3000 : false;
    },
  });
}

export function useConsultableDocuments() {
  return useQuery({
    queryKey: CONSULTABLE_KEY,
    queryFn: () => apiClient.get<Document[]>('/documents/consultable'),
  });
}

export function useRoles() {
  return useQuery({
    queryKey: ROLES_KEY,
    queryFn: () => apiClient.get<Role[]>('/documents/roles'),
  });
}

export function useUploadDocument() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      return apiClient.upload<Document>('/documents/upload', formData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DOCUMENTS_KEY });
    },
  });
}

export function useDeleteDocument() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => apiClient.delete(`/documents/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DOCUMENTS_KEY });
      queryClient.invalidateQueries({ queryKey: CONSULTABLE_KEY });
    },
  });
}

export function useSetDocumentPermissions() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; roleIds: string[] }) =>
      apiClient.put(`/documents/${vars.id}/permissions`, { roleIds: vars.roleIds }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DOCUMENTS_KEY });
    },
  });
}

export function useRenameDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; title: string }) =>
      apiClient.patch(`/documents/${vars.id}`, { title: vars.title }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DOCUMENTS_KEY });
      queryClient.invalidateQueries({ queryKey: CONSULTABLE_KEY });
    },
  });
}

export function useSetDocumentPreference() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; isPinned?: boolean; isHidden?: boolean }) =>
      apiClient.patch(`/documents/${vars.id}/preference`, { isPinned: vars.isPinned, isHidden: vars.isHidden }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DOCUMENTS_KEY });
      queryClient.invalidateQueries({ queryKey: CONSULTABLE_KEY });
    },
  });
}
