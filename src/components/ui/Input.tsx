import { forwardRef } from "react";
import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes, SelectHTMLAttributes } from "react";
import { cn } from "../../utils/cn";

const base =
  "w-full rounded-2xl border border-cyan-500/50 bg-slate-900/80 px-4 py-3 text-sm text-slate-100 shadow-lg shadow-cyan-500/20 transition placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/40 disabled:cursor-not-allowed disabled:opacity-60 dark:border-cyan-500/50 dark:bg-slate-900/80 dark:text-slate-100 dark:placeholder:text-slate-500 backdrop-blur-sm";

interface FieldProps {
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  leftIcon?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & FieldProps>(
  function Input({ label, hint, error, required, leftIcon, className, id, ...rest }, ref) {
    const inputId = id ?? rest.name;
    return (
      <div className="flex w-full flex-col gap-1.5">
        {label && (
          <label htmlFor={inputId} className="text-sm font-medium text-cyan-300 dark:text-cyan-300">
            {label}
            {required && <span className="ml-0.5 text-rose-500">*</span>}
          </label>
        )}
        <div className="relative">
          {leftIcon && (
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-cyan-400">
              {leftIcon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            aria-invalid={error ? true : undefined}
            aria-describedby={hint || error ? `${inputId}-hint` : undefined}
            className={cn(base, leftIcon && "pl-9", className)}
            {...rest}
          />
        </div>
        {(hint || error) && (
          <p
            id={`${inputId}-hint`}
            className={cn(
              "text-xs",
              error ? "text-rose-600 dark:text-rose-400" : "text-slate-500 dark:text-slate-400",
            )}
          >
            {error ?? hint}
          </p>
        )}
      </div>
    );
  },
);

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & FieldProps>(
  function Textarea({ label, hint, error, required, className, id, ...rest }, ref) {
    const inputId = id ?? rest.name;
    return (
      <div className="flex w-full flex-col gap-1.5">
        {label && (
          <label htmlFor={inputId} className="text-sm font-medium text-cyan-300 dark:text-cyan-300">
            {label}
            {required && <span className="ml-0.5 text-rose-500">*</span>}
          </label>
        )}
        <textarea
          ref={ref}
          id={inputId}
          aria-invalid={error ? true : undefined}
          rows={4}
          className={cn(base, "min-h-[96px] resize-y py-2", className)}
          {...rest}
        />
        {(hint || error) && (
          <p
            id={`${inputId}-hint`}
            className={cn("text-xs", error ? "text-rose-600 dark:text-rose-400" : "text-slate-500 dark:text-slate-400")}
          >
            {error ?? hint}
          </p>
        )}
      </div>
    );
  },
);

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement>, FieldProps {
  options: Array<{ label: string; value: string }>;
  placeholder?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, hint, error, required, options, placeholder, className, id, ...rest },
  ref,
) {
  const inputId = id ?? rest.name;
  return (
    <div className="flex w-full flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-cyan-300 dark:text-cyan-300">
          {label}
          {required && <span className="ml-0.5 text-rose-500">*</span>}
        </label>
      )}
      <select
        ref={ref}
        id={inputId}
        aria-invalid={error ? true : undefined}
        className={cn(base, "appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 fill=%22none%22 stroke=%22%2364748b%22 viewBox=%220 0 24 24%22><path stroke-linecap=%22round%22 stroke-linejoin=%22round%22 stroke-width=%222%22 d=%22m19 9-7 7-7-7%22/></svg>')] bg-[position:right_0.75rem_center] bg-no-repeat pr-9", className)}
        {...rest}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {(hint || error) && (
        <p
          id={`${inputId}-hint`}
          className={cn("text-xs", error ? "text-rose-600 dark:text-rose-400" : "text-slate-500 dark:text-slate-400")}
        >
          {error ?? hint}
        </p>
      )}
    </div>
  );
});
