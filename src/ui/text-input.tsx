import { Field, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";

export function TextInput({
  label,
  type = "text",
  value,
  onValueChange,
}: {
  label: string;
  type?: "text" | "email" | "password";
  value: string;
  onValueChange: (value: string) => void;
}) {
  return (
    <Field className="grid min-w-0 gap-2">
      <FieldLabel className="text-sm font-medium">{label}</FieldLabel>
      <Input
        value={value}
        onValueChange={onValueChange}
        type={type}
        required={type !== "text"}
        maxLength={type === "text" ? 60 : undefined}
        autoComplete={
          type === "password" ? "current-password" : type === "email" ? "username" : "off"
        }
        className="h-12 w-full min-w-0 rounded-lg border border-muted-foreground px-3 focus:outline-2 focus:outline-offset-2"
      />
    </Field>
  );
}
