import { Card, CardContent } from '@/shared/components/atoms/Card';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
}

// A stat is a label, a figure and what it counts. Nothing else.
export function StatCard({ title, value, subtitle }: StatCardProps) {
  return (
    <Card>
      <CardContent className="p-5">
        <p className="text-sm text-fg-3">{title}</p>
        <p className="mt-2 text-3xl font-medium leading-none text-fg truncate">{value}</p>
        {subtitle && <p className="mt-2 text-sm text-fg-3">{subtitle}</p>}
      </CardContent>
    </Card>
  );
}
