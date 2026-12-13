import { Card, CardContent } from '@/shared/components/atoms/Card';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  /** The figure the screen exists to show: larger, and wider in the grid */
  featured?: boolean;
}

// A stat is a label, a figure and what it counts. Nothing else.
export function StatCard({ title, value, subtitle, featured = false }: StatCardProps) {
  return (
    <Card className={featured ? "sm:col-span-2" : ""}>
      <CardContent className="p-5">
        <p className="text-sm text-fg-3">{title}</p>
        <p className={`mt-2 font-medium leading-none text-fg truncate ${featured ? "text-4xl" : "text-2xl"}`}>{value}</p>
        {subtitle && <p className="mt-2 text-sm text-fg-3">{subtitle}</p>}
      </CardContent>
    </Card>
  );
}
