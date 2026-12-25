import type { ReactNode } from 'react';
import { FileDashed } from '@phosphor-icons/react';

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-md gap-sm">
      <div className="w-12 h-12 rounded-md bg-muted border border-border-subtle text-text-muted flex items-center justify-center">
        {icon ?? <FileDashed size={24} weight="regular" aria-hidden="true" />}
      </div>
      <p className="text-sm font-semibold text-text-primary">{title}</p>
      {description && <p className="text-xs text-text-muted max-w-[24rem]">{description}</p>}
      {action && <div className="pt-sm">{action}</div>}
    </div>
  );
}
