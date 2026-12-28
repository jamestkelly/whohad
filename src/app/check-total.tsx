"use client";

import { useState } from "react";
import { AmountInput } from "../ui/amount-input";
import { AmountDialog } from "../ui/dialog";

function feedback(value: string, total: string) {
  if (!value) return "Enter the total from the sample bill.";
  if (!/^\d+([.,]\d{1,2})?$/.test(value)) return "Use up to two decimal places.";
  const [whole, fraction = ""] = value.split(/[.,]/);
  const amount = `${whole.replace(/^0+(?=\d)/, "")}.${fraction.padEnd(2, "0")}`;
  return amount === total ? "Matches the sample bill." : `The sample bill totals $${total}.`;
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
