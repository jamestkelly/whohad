import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@ui-sdk/react/dialog";
import type { ReactNode } from "react";
import { useLanguage } from "../features/language";

export function AmountDialog({ title, children }: { title: string; children: ReactNode }) {
  const { t } = useLanguage();
  return (
    <Dialog>
      <DialogTrigger className="mt-4 min-h-11 w-full rounded-full border border-border font-sans text-sm font-medium hover:border-foreground focus-visible:outline-2 focus-visible:outline-offset-2">
        {title}
      </DialogTrigger>
      <DialogBackdrop className="fixed inset-0 bg-backdrop" />
      <DialogContent
        initialFocus="input"
        className="fixed inset-0 m-auto h-fit max-h-[90dvh] w-[calc(100%-2rem)] max-w-sm overflow-y-auto rounded-xl border border-border bg-background p-6 font-sans text-base shadow-raised"
      >
        <DialogTitle className="mb-5 text-xl font-semibold">{title}</DialogTitle>
        {children}
        <DialogClose className="mt-5 min-h-11 w-full rounded-full bg-foreground text-sm font-medium text-background focus-visible:outline-2 focus-visible:outline-offset-2">
          {t("close")}
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}
