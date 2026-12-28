export function EmptyMessage({ text }: { text: string }) {
  return (
    <p className="flex h-full items-center justify-center p-4 text-center text-sm text-table">
      {text}
    </p>
  );
}
