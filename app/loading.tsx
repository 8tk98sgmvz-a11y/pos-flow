export default function Loading() {
  return (
    <div className="flex min-h-[40vh] items-start justify-center bg-background px-4 pt-10">
      <div className="w-full max-w-md space-y-3">
        <div className="h-3.5 w-24 animate-pulse rounded bg-surface-raised" />
        <div className="h-20 animate-pulse rounded-xl border border-[rgb(var(--ds-color-border)_/_var(--ds-border-opacity))] bg-surface" />
      </div>
    </div>
  );
}
