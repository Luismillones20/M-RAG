import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DocumentsTable } from '@/components/documents/DocumentsTable';
import { DocumentUploader } from '@/components/documents/DocumentUploader';

export default function DocumentsPage() {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Documentos</CardTitle>
        <DocumentUploader />
      </CardHeader>
      <CardContent>
        <DocumentsTable />
      </CardContent>
    </Card>
  );
}
