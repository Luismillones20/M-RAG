'use client';

import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuditMetrics } from '@/hooks/useAuditLogs';

// Single series (query count) -> one sequential hue, no legend needed (title says
// what's plotted). Thin bars, rounded data-end at the tip, recessive gridlines,
// value labeled at the bar's end instead of a cluttered per-point label everywhere.
export function TopDocumentsChart() {
  const { data: metrics, isLoading } = useAuditMetrics();

  if (isLoading) {
    return <Skeleton className="h-72 w-full" />;
  }

  const documents = metrics?.topDocuments ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Documentos más consultados</CardTitle>
      </CardHeader>
      <CardContent>
        {documents.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Aún no hay consultas registradas.
          </p>
        ) : (
          <ResponsiveContainer width="100%" height={Math.max(documents.length * 40, 120)}>
            <BarChart data={documents} layout="vertical" margin={{ left: 8, right: 24 }}>
              <CartesianGrid horizontal={false} stroke="hsl(var(--border))" />
              <XAxis
                type="number"
                allowDecimals={false}
                tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                axisLine={{ stroke: 'hsl(var(--border))' }}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="title"
                width={160}
                tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: 'hsl(var(--accent))' }}
                contentStyle={{
                  background: 'hsl(var(--popover))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: 8,
                  fontSize: 12,
                }}
                labelStyle={{ color: 'hsl(var(--popover-foreground))' }}
              />
              <Bar dataKey="count" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} maxBarSize={20}>
                <LabelList
                  dataKey="count"
                  position="right"
                  style={{ fill: 'hsl(var(--foreground))', fontSize: 12 }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}
