/** A grey block standing in for data that is loading. The caller's classes give it its size. */
export function Skeleton({ className }: { className: string }) {
  return (
    <div
      aria-hidden
      className={`animate-skeleton rounded-control bg-skeleton motion-reduce:animate-skeleton-still ${className}`}
    />
  );
}
