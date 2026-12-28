import type { ComponentProps } from "react";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

export function DashboardSearchInput({ className, ...props }: ComponentProps<"input">) {
  return (
    <label
      className={cn(
        "bg-card focus-within:ring-ring flex h-9 min-w-0 items-center gap-2 rounded-full px-3 text-xs focus-within:ring-2",
        className,
      )}
    >
      <Search aria-hidden="true" className="text-muted-foreground size-3.5 shrink-0" />
      <input {...props} type="search" className="min-w-0 flex-1 outline-none" />
    </label>
  );
}
