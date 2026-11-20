import { forwardRef, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const base =
  "champ w-full rounded-xl border border-ligne-2 bg-champ px-3.5 text-texte placeholder:text-pale outline-none transition-[border-color,box-shadow] duration-200 focus:border-bleu/70 focus:shadow-[0_0_0_3px_var(--anneau)] disabled:opacity-50";

export const Saisie = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Saisie({ className, ...props }, ref) {
  return <input ref={ref} className={cn(base, "h-11", className)} {...props} />;
});

export const Zone = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Zone({ className, ...props }, ref) {
  return <textarea ref={ref} className={cn(base, "min-h-24 py-3 leading-relaxed", className)} {...props} />;
});

export const Liste = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Liste({ className, children, ...props }, ref) {
  return (
    <div className="relative min-w-0">
      <select ref={ref} className={cn(base, "h-11 min-w-0 appearance-none truncate pr-10", className)} {...props}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-doux" />
    </div>
  );
});

export function Etiquette({ children, className, htmlFor }: { children: ReactNode; className?: string; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className={cn("etiquette mb-1.5 block text-[13px] font-medium text-doux", className)}>
      {children}
    </label>
  );
}

export function Groupe({ label, aide, children, className }: { label: string; aide?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <Etiquette>{label}</Etiquette>
      {children}
      {aide ? <p className="mt-1.5 text-xs text-pale">{aide}</p> : null}
    </div>
  );
}
