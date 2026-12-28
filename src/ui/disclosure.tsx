import { Chevron } from "./chevron";

export function DisclosureSummary({ children }: { children: string }) {
  return (
    <summary className="relative flex min-h-11 cursor-pointer list-none items-center rounded-lg py-3 pr-10 text-sm font-medium hover:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 [details[open]>&_svg]:rotate-180 [&::-webkit-details-marker]:hidden">
      {children}
      <Chevron />
    </summary>
  );
}
