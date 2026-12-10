import { cn } from "@/lib/utils";

type FormFieldErrorProps = {
  message?: string;
  className?: string;
};

export function FormFieldError({ message, className }: FormFieldErrorProps) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className={cn(
        "mt-1 text-[11px] font-medium leading-snug text-destructive",
        className,
      )}
    >
      {message}
    </p>
  );
}

export function fieldInvalidClass(invalid: boolean) {
  return invalid
    ? "border-destructive/60 focus-visible:ring-destructive/30"
    : "";
}