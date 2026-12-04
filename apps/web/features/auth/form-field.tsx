'use client';

import { Input } from '@supporters/ui-web/components/input';
import { Label } from '@supporters/ui-web/components/label';
import { cn } from '@supporters/ui-web/lib/utils';
import { Eye, EyeOff } from 'lucide-react';
import { useId, useState, type ComponentProps, type ReactNode } from 'react';

interface FormFieldProps extends ComponentProps<typeof Input> {
  label: string;
  error?: string;
  /** Rendered beside the label, e.g. a "Forgot password?" link. */
  labelAside?: ReactNode;
  /** Optional leading icon rendered inside the left edge of the input. */
  leadingIcon?: ReactNode;
}

/** A labelled input whose error is linked with `aria-describedby` and announced. */
export function FormField({
  label,
  error,
  labelAside,
  leadingIcon,
  id,
  type,
  className,
  ...inputProps
}: FormFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';
  const resolvedType = isPassword ? (showPassword ? 'text' : 'password') : type;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={inputId} className="text-xs font-semibold text-foreground">
          {label}
        </Label>
        {labelAside}
      </div>
      <div className="relative">
        {leadingIcon && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted-foreground [&_svg]:size-4"
          >
            {leadingIcon}
          </span>
        )}
        <Input
          id={inputId}
          type={resolvedType}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={cn(
            'h-11 rounded-xl bg-card border-border',
            leadingIcon && 'pl-10',
            isPassword && 'pr-10',
            className,
          )}
          {...inputProps}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute top-1/2 right-3 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        )}
      </div>
      {error && (
        <p id={errorId} className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

/** Errors from the API that belong to the whole form. */
export function FormError({ message }: { message: string | null }) {
  return (
    <p role="alert" aria-live="assertive" className="text-sm text-destructive empty:hidden">
      {message}
    </p>
  );
}
