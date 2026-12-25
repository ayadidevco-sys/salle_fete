export interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className = 'h-4 w-full' }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={['rounded-sm bg-muted animate-pulse motion-reduce:animate-none', className].join(' ')}
    />
  );
}
