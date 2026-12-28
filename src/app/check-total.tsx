"use client";

import { useState } from "react";
import { parseMoney } from "../domains/money";
import { AmountInput } from "../ui/amount-input";
import { AmountDialog } from "../ui/dialog";
import { useLanguage } from "../features/language";
import { amount as format } from "../features/receipt";

function feedback(value: string, total: number, { t, locale }: ReturnType<typeof useLanguage>) {
  if (!value) return t("enterSample");
  const amount = parseMoney(value, "AUD");
  if (!amount) return t("decimals");
  return amount.minor === total
    ? t("matches")
    : t("sampleTotal", { total: format(total, "AUD", locale) });
}

export function CheckTotal({ total }: { total: number }) {
  const language = useLanguage();
  const { t } = language;
  const [value, setValue] = useState("");
  return (
    <AmountDialog title={t("check")}>
      <AmountInput label={t("sampleInput")} value={value} onValueChange={setValue} />
      <p role="status" className="mt-3 text-sm text-muted-foreground">
        {feedback(value, total, language)}
      </p>
    </AmountDialog>
  );
}
