"use client";

import { useState } from "react";
import { parseMoney } from "../domains/money";
import { AmountInput } from "../ui/amount-input";
import { AmountDialog } from "../ui/dialog";

function feedback(value: string, total: string) {
  if (!value) return "Enter the total from the sample bill.";
  const amount = parseMoney(value, "AUD");
  if (!amount) return "Use up to two decimal places.";
  return amount.minor === parseMoney(total, "AUD")?.minor
    ? "Matches the sample bill."
    : `The sample bill totals $${total}.`;
}

export function CheckTotal({ total }: { total: string }) {
  const [value, setValue] = useState("");
  return (
    <AmountDialog title="Check total">
      <AmountInput label="Receipt total (AUD)" value={value} onValueChange={setValue} />
      <p role="status" className="mt-3 text-sm text-muted-foreground">
        {feedback(value, total)}
      </p>
    </AmountDialog>
  );
}
