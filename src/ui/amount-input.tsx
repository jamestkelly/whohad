import { Field, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";

export function AmountInput({
  label,
  value,
  onValueChange,
}: {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
}) {
  return (
    <Field className="grid gap-2">
      <FieldLabel className="text-sm font-medium">{label}</FieldLabel>
      <Input
        inputMode="decimal"
        value={value}
        onValueChange={onValueChange}
        className="h-12 w-full min-w-0 rounded-lg border border-muted-foreground px-3 font-mono text-amount tabular-nums focus:outline-2 focus:outline-offset-2"
      />
    </Field>
  );
}
