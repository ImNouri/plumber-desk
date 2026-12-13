import type { ButtonHTMLAttributes, InputHTMLAttributes } from "react";

type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";

const base =
  "inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2.5 " +
  "text-sm font-semibold transition-colors disabled:opacity-50 " +
  "disabled:pointer-events-none";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-accent text-accent-ink hover:bg-teal-800 active:bg-teal-900",
  secondary:
    "border border-line bg-surface text-ink hover:border-slate-300 hover:bg-slate-50 active:bg-slate-100",
  danger: "bg-red-50 text-red-700 hover:bg-red-100 active:bg-red-200",
  ghost: "text-muted hover:bg-black/5 hover:text-ink",
};

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return (
    <button className={`${base} ${variants[variant]} ${className}`} {...props} />
  );
}

export function Input({
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={
        "w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 " +
        "text-base text-ink placeholder:text-slate-400 " +
        "focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15 " +
        className
      }
      {...props}
    />
  );
}

export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl border border-line bg-surface shadow-sm ${className}`}
    >
      {children}
    </div>
  );
}

export function money(cents: number) {
  return new Intl.NumberFormat("nl-BE", {
    style: "currency",
    currency: "EUR",
  }).format(cents / 100);
}
