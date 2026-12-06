import { CircleAlertIcon } from "lucide-react";
import { cn } from "cn";

// A form's error, shown in place (not only as a toast that disappears) and
// announced by screen readers when it appears (WCAG 3.3.1, 4.1.3).
// Point the invalid fields' aria-describedby at `id`.
export function FormError({
  id,
  message,
  className,
}: {
  id: string;
  message: string | null;
  className?: string;
}) {
  return (
    // Always in the DOM (empty when there is no error): a live region has to
    // exist before its text changes for screen readers to announce it.
    <div id={id} role="alert" className={cn(message ? className : "sr-only")}>
      {message && (
        <p className="flex items-start gap-2 rounded-xl border border-danger-line bg-danger-soft px-3 py-2.5 text-sm font-medium text-destructive">
          <CircleAlertIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
          {message}
        </p>
      )}
    </div>
  );
}
