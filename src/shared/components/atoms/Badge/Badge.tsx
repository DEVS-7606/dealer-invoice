import type { ReactNode } from 'react';

type BadgeVariant = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

interface BadgeProps {
  variant?: BadgeVariant;
  children: ReactNode;
  className?: string;
}

// Status is a quiet dot plus a word. Color carries meaning only.
const dotStyles: Record<BadgeVariant, string> = {
  success: 'bg-st-paid',
  warning: 'bg-st-unpaid',
  danger: 'bg-st-overdue',
  info: 'bg-st-review',
  neutral: 'bg-fg-3',
};

export function Badge({ variant = 'neutral', children, className = '' }: BadgeProps) {
  return (
    <span className={`inline-flex items-center gap-2 text-sm text-fg-2 ${className}`}>
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotStyles[variant]}`} aria-hidden="true" />
      {children}
    </span>
  );
}
