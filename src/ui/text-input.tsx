import { Field, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";

export function TextInput({
  label,
  value,
  onValueChange,
}: {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
}) {
  return (
    <Field className="grid min-w-0 gap-2">
      <FieldLabel className="text-sm font-medium">{label}</FieldLabel>
      <Input
        value={value}
        onValueChange={onValueChange}
        maxLength={60}
        autoComplete="off"
        className="h-12 w-full min-w-0 rounded-lg border border-muted-foreground px-3 focus:outline-2 focus:outline-offset-2"
      />
    </Field>
  );
}
