"use client";

import { Button } from "@ui-sdk/react/button";
import type { ReactNode } from "react";

const variants = {
  primary: "gap-4 rounded-full bg-foreground px-5 text-background",
  ghost: "gap-2",
};

export function ButtonLink({
  href,
  variant,
  children,
}: {
  href: string;
  variant: keyof typeof variants;
  children: ReactNode;
}) {
  return (
    <Button
      render={<a href={href} />}
      className={`flex min-h-11 w-fit items-center text-[0.9375rem] font-[550] hover:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-foreground ${variants[variant]}`}
    >
      {children}
    </Button>
  );
}
