import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}

export function PageHeader({ title, subtitle, action }: PageHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
      <div>
        <h1 className="text-3xl font-medium leading-tight text-fg">{title}</h1>
        {subtitle && <p className="text-sm text-fg-3 mt-1">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
