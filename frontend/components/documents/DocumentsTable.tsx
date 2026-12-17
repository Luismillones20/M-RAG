'use client';

import { useEffect, useState } from 'react';
import { Trash2, Eye, Pencil, Check, X } from 'lucide-react';
import { format } from 'date-fns';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { DocumentStatusBadge } from './DocumentStatusBadge';
import { useDocuments, useDeleteDocument, useRoles, useSetDocumentPermissions, useRenameDocument } from '@/hooks/useDocuments';
import { formatBytes } from '@/lib/format';
import { useCurrentUser } from '@/hooks/useAuth';
import type { Document } from '@/lib/types';

function isAdminRole(roleName?: string) {
  const r = (roleName || '').toLowerCase();
  return r === 'admin' || r === 'administrador' || r === 'administrator';
}

function RolePermissionsCell({
  doc,
  consultorRoles,
}: {
  doc: Document;
  consultorRoles: { id: string; name: string }[];
}) {
  const setPerms = useSetDocumentPermissions();
  const serverAssigned = (doc.permissions || []).map((p) => p.role_id);
  const [assigned, setAssigned] = useState<string[]>(serverAssigned);

  // Sync when server data changes (after refetch), but not while a save is in flight.
  useEffect(() => {
    if (!setPerms.isPending) {
      setAssigned((doc.permissions || []).map((p) => p.role_id));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc.id, (doc.permissions || []).map((p) => p.role_id).sort().join(','), setPerms.isPending]);

  function toggle(roleId: string) {
    const next = assigned.includes(roleId) ? assigned.filter((id) => id !== roleId) : [...assigned, roleId];
    setAssigned(next); // optimistic local state prevents race conditions between clicks
    setPerms.mutate({ id: doc.id, roleIds: next }, {
      onError: () => {
        // revert to server state on error
        setAssigned((doc.permissions || []).map((p) => p.role_id));
      },
    });
  }

  return (
    <div className="flex flex-wrap gap-1">
      {consultorRoles.map((r) => {
        const on = assigned.includes(r.id);
        return (
          <button
            key={r.id}
            type="button"
            onClick={() => toggle(r.id)}
            className={`rounded border px-2 py-0.5 text-xs ${on ? 'bg-primary text-primary-foreground' : 'bg-background text-muted-foreground'}`}
            disabled={setPerms.isPending}
            title={on ? `Quitar acceso a ${r.name}` : `Dar acceso a ${r.name}`}
          >
            {r.name}
          </button>
        );
      })}
      {consultorRoles.length === 0 && <span className="text-xs text-muted-foreground">Sin roles</span>}
      {setPerms.isPending && <span className="text-xs text-muted-foreground">Guardando...</span>}
    </div>
  );
}

export function DocumentsTable() {
  const { data: documents, isLoading } = useDocuments();
  const deleteDoc = useDeleteDocument();
  const renameDoc = useRenameDocument();
  const { data: roles } = useRoles();
  const { data: user } = useCurrentUser();
  const admin = isAdminRole(user?.roleName);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');

  function openFile(id: string) {
    window.open(`/api/backend/documents/${id}/file`, '_blank', 'noopener,noreferrer');
  }

  function startRename(doc: Document) {
    setEditingId(doc.id);
    setEditingTitle(doc.title);
  }

  function saveRename(doc: Document) {
    const title = editingTitle.trim();
    if (!title || title === doc.title) { setEditingId(null); return; }
    renameDoc.mutate({ id: doc.id, title }, { onSuccess: () => setEditingId(null) });
  }

  if (isLoading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    );
  }

  if (!documents || documents.length === 0) {
    return <p className="py-8 text-center text-sm text-muted-foreground">Aún no hay documentos.</p>;
  }

  const consultorRoles = (roles || []).filter((r) => !isAdminRole(r.name));

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Título</TableHead>
          <TableHead>Estado</TableHead>
          {admin && <TableHead>Acceso (roles)</TableHead>}
          <TableHead>Tamaño</TableHead>
          <TableHead>Subido</TableHead>
          <TableHead className="w-28">Acciones</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {documents.map((doc) => (
          <TableRow key={doc.id}>
            <TableCell className="font-medium">
              {editingId === doc.id ? (
                <div className="flex items-center gap-1">
                  <Input value={editingTitle} onChange={(e) => setEditingTitle(e.target.value)} className="h-8" />
                  <Button variant="ghost" size="icon" onClick={() => saveRename(doc)} disabled={renameDoc.isPending} title="Guardar">
                    <Check className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => setEditingId(null)} title="Cancelar">
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <span>{doc.title}</span>
              )}
            </TableCell>
            <TableCell className="max-w-[360px]">
              <div className="space-y-1">
                <DocumentStatusBadge status={doc.status} />
                {doc.status === 'failed' && doc.indexing_error ? (
                  <p className="whitespace-normal text-xs text-destructive" title={doc.indexing_error}>
                    {doc.indexing_error}
                  </p>
                ) : null}
              </div>
            </TableCell>
            {admin && (
              <TableCell>
                <RolePermissionsCell doc={doc} consultorRoles={consultorRoles} />
              </TableCell>
            )}
            <TableCell>{formatBytes(doc.file_size)}</TableCell>
            <TableCell>{format(new Date(doc.created_at), 'dd MMM yyyy')}</TableCell>
            <TableCell>
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="icon" onClick={() => openFile(doc.id)} title="Ver documento">
                  <Eye className="h-4 w-4 text-muted-foreground" />
                </Button>
                {admin && (
                  <>
                    <Button variant="ghost" size="icon" onClick={() => startRename(doc)} title="Renombrar">
                      <Pencil className="h-4 w-4 text-muted-foreground" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => deleteDoc.mutate(doc.id)}
                      disabled={deleteDoc.isPending}
                      title="Eliminar"
                    >
                      <Trash2 className="h-4 w-4 text-muted-foreground" />
                    </Button>
                  </>
                )}
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
