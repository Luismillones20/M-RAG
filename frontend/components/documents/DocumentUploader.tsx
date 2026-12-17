'use client';

import { useRef } from 'react';
import { Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useUploadDocument } from '@/hooks/useDocuments';
import { useToast } from '@/hooks/use-toast';

export function DocumentUploader() {
  const inputRef = useRef<HTMLInputElement>(null);
  const upload = useUploadDocument();
  const { toast } = useToast();

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    upload.mutate(file, {
      onSuccess: () => {
        toast({ title: 'Documento subido', description: `${file.name} se está procesando.` });
      },
      onError: (err) => {
        const message =
          err instanceof Error && err.message
            ? err.message
            : 'No se pudo subir el documento.';
        toast({
          title: 'Error al subir',
          description: message,
          variant: 'destructive',
        });
      },
    });

    e.target.value = '';
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,application/pdf"
        className="hidden"
        onChange={handleFileChange}
      />
      <Button onClick={() => inputRef.current?.click()} disabled={upload.isPending} className="gap-2">
        <Upload className="h-4 w-4" />
        {upload.isPending ? 'Subiendo...' : 'Subir documento'}
      </Button>
    </>
  );
}
