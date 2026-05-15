export function LoadingOverlay() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="flex flex-col items-center gap-2">
        <div className="animate-spin h-8 w-8 border-2 border-current border-t-transparent text-accent rounded-full" />
      </div>
    </div>
  );
}
