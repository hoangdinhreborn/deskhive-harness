import { LoaderCircle } from "lucide-react";

export function DashboardLoading({ message = "Đang tải trang…" }: { message?: string }) {
  return (
    <div role="status" className="flex flex-1 min-h-0 flex-col items-center justify-center gap-3 p-6 text-sm text-muted-foreground">
      <LoaderCircle aria-hidden="true" className="h-7 w-7 text-primary motion-safe:animate-spin" />
      <span>{message}</span>
    </div>
  );
}
