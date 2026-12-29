import {
  Select as Root,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
} from "@ui-sdk/react/select";
import { Chevron } from "./chevron";

export function Select({
  label,
  value,
  items,
  onChange,
  className,
}: {
  label: string;
  value: string;
  items: { value: string; label: string; lang?: string }[];
  onChange: (value: string) => void;
  className: string;
}) {
  return (
    <div className={className}>
      <Root
        items={items}
        value={value}
        onValueChange={(next) => {
          if (next !== null) onChange(next);
        }}
      >
        <SelectTrigger
          aria-label={label}
          className="relative flex h-11 w-full cursor-pointer items-center rounded-lg border border-border bg-background pr-10 pl-4 text-sm font-medium hover:border-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 data-open:border-muted-foreground [&>svg]:-mr-px"
        >
          <SelectValue />
          <Chevron />
        </SelectTrigger>
        <SelectContent
          align="start"
          sideOffset={6}
          className="m-0 max-h-[min(20rem,var(--available-height))] w-(--anchor-width) overflow-y-auto overscroll-contain rounded-lg border border-border bg-background p-1 text-sm font-medium text-foreground shadow-raised"
        >
          {items.map((item) => (
            <SelectItem
              key={item.value}
              lang={item.lang}
              value={item.value}
              className="flex min-h-11 cursor-pointer items-center justify-between rounded-md px-3 outline-none select-none data-highlighted:bg-foreground/10"
            >
              {item.label}
              <SelectItemIndicator>
                <svg aria-hidden="true" className="size-4" viewBox="0 0 16 16" fill="none">
                  <path
                    d="m3 8 3 3 7-7"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </SelectItemIndicator>
            </SelectItem>
          ))}
        </SelectContent>
      </Root>
    </div>
  );
}
