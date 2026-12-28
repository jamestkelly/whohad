import type { ComponentProps } from "react";
import { Chevron } from "./chevron";

export function Select({ className = "", ...props }: ComponentProps<"select">) {
  return (
    <span className={`relative inline-flex ${className}`}>
      <select
        {...props}
        className="h-11 w-full cursor-pointer appearance-none rounded-lg border border-border bg-background pr-10 pl-4 text-sm font-medium hover:border-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2"
      />
      <Chevron />
    </span>
  );
}
