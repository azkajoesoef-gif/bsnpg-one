"use client";

import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from "react";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

const buttonVariants: Record<ButtonVariant, string> = {
  primary: "border border-[#D7B653] bg-[#D7B653] text-[#0B1B30] shadow-[0_6px_18px_rgba(185,145,43,.16)] hover:border-[#E8CA78] hover:bg-[#E8CA78]",
  secondary: "border border-[#395472] bg-[#142B47] text-[#E5EDF7] hover:border-[#53708F] hover:bg-[#1A3656]",
  ghost: "border border-transparent bg-transparent text-[#AFC0D4] hover:bg-white/[.06] hover:text-white",
  danger: "border border-[#854B56] bg-[#3A202A] text-[#FFB5BC] hover:bg-[#512A35]",
};

const buttonSizes: Record<ButtonSize, string> = {
  sm: "min-h-9 rounded-lg px-3 text-xs",
  md: "min-h-10 rounded-[10px] px-3.5 text-sm",
  lg: "min-h-11 rounded-xl px-4 text-sm",
};

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return (
    <button
      type={type}
      className={[
        "inline-flex items-center justify-center gap-2 font-semibold transition-all duration-200",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D7B653] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1B30]",
        "disabled:pointer-events-none disabled:opacity-45",
        buttonVariants[variant],
        buttonSizes[size],
        className,
      ].join(" ")}
      {...props}
    />
  );
}

export function IconActionButton({
  label,
  tone = "neutral",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; tone?: "neutral" | "success" | "danger" }) {
  const tones = {
    neutral: "border-[#395472] bg-[#142B47] text-[#D8E3F0] hover:bg-[#1A3656]",
    success: "border-[#286A5A] bg-[#123B36] text-[#83E0BB] hover:bg-[#194B42]",
    danger: "border-[#854B56] bg-[#3A202A] text-[#FFB5BC] hover:bg-[#512A35]",
  };
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      className={[
        "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D7B653] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1B30]",
        tones[tone],
        className,
      ].join(" ")}
      {...props}
    />
  );
}

const statusTones: Record<string, string> = {
  "Aktif": "bg-[#153D35] text-[#8AE0BC] ring-[#286A5A]",
  "Selesai": "bg-[#153D35] text-[#8AE0BC] ring-[#286A5A]",
  "Aktif di TPS": "bg-[#153D35] text-[#8AE0BC] ring-[#286A5A]",
  "Terverifikasi": "bg-[#163752] text-[#9AD8F6] ring-[#2C6282]",
  "Diterima": "bg-[#163752] text-[#9AD8F6] ring-[#2C6282]",
  "Berlangsung": "bg-[#163752] text-[#9AD8F6] ring-[#2C6282]",
  "Ditinjau": "bg-[#40371F] text-[#E9D08A] ring-[#806B39]",
  "Perlu verifikasi": "bg-[#40371F] text-[#E9D08A] ring-[#806B39]",
  "Perlu informasi": "bg-[#422B22] text-[#F4B98F] ring-[#81523D]",
  "Ditindaklanjuti": "bg-[#302849] text-[#C8B1F3] ring-[#62508A]",
  "Ditugaskan": "bg-[#302849] text-[#C8B1F3] ring-[#62508A]",
  "Tinggi": "bg-[#422B22] text-[#F4B98F] ring-[#81523D]",
  "Mendesak": "bg-[#48232C] text-[#FFB2BB] ring-[#854B56]",
  "Draft": "bg-[#1A3453] text-[#B9C8DA] ring-[#395472]",
  "Direncanakan": "bg-[#1A3453] text-[#B9C8DA] ring-[#395472]",
  "Belum check-in": "bg-[#1A3453] text-[#B9C8DA] ring-[#395472]",
  "Nonaktif": "bg-[#1A3453] text-[#B9C8DA] ring-[#395472]",
  "Cuti": "bg-[#163752] text-[#9AD8F6] ring-[#2C6282]",
};

export function StatusBadge({ status, className = "" }: { status: string; className?: string }) {
  return (
    <span
      className={[
        "inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1",
        "text-[10px] font-semibold leading-4 ring-1 ring-inset",
        statusTones[status] || "bg-[#1A3453] text-[#B9C8DA] ring-[#395472]",
        className,
      ].join(" ")}
    >
      <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-current opacity-80" aria-hidden="true" />
      {status}
    </span>
  );
}

export function MetricCard({
  label,
  value,
  detail,
  icon,
  tone = "gold",
  className = "",
}: {
  label: string;
  value: string | number;
  detail?: string;
  icon?: ReactNode;
  tone?: "navy" | "blue" | "violet" | "green" | "gold";
  className?: string;
}) {
  const iconTones = {
    navy: "bg-[#1A3453] text-[#C5D5E8]",
    blue: "bg-[#163752] text-[#9AD8F6]",
    violet: "bg-[#302849] text-[#C8B1F3]",
    green: "bg-[#153D35] text-[#8AE0BC]",
    gold: "bg-[#40371F] text-[#E9D08A]",
  };
  return (
    <article className={[
      "group relative min-w-0 overflow-hidden rounded-[16px] border border-[#29415F] bg-[#10243D] p-4 sm:p-[18px]",
      "shadow-[0_12px_28px_rgba(0,0,0,.13)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#49617D]",
      "before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/15 before:to-transparent",
      className,
    ].join(" ")}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-medium leading-snug text-[#9DAFC4] sm:text-xs">{label}</p>
          <p className="mt-2 text-[27px] font-bold tabular-nums tracking-tight text-[#F2F6FC] sm:text-[30px]">{value}</p>
          {detail && <p className="mt-1.5 text-[10px] leading-snug text-[#8298B1] sm:text-[11px]">{detail}</p>}
        </div>
        {icon && <span className={"flex h-10 w-10 shrink-0 items-center justify-center rounded-xl " + iconTones[tone]}>{icon}</span>}
      </div>
    </article>
  );
}

export function SectionCard({
  className = "",
  children,
  ...props
}: HTMLAttributes<HTMLElement> & { children: ReactNode }) {
  return (
    <section
      className={[
        "min-w-0 overflow-hidden rounded-[18px] border border-[#29415F] bg-[#10243D]",
        "shadow-[0_14px_32px_rgba(0,0,0,.14)]",
        className,
      ].join(" ")}
      {...props}
    >
      {children}
    </section>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className = "",
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={["flex min-w-0 flex-wrap items-end justify-between gap-4", className].join(" ")}>
      <div className="min-w-0 flex-1">
        {eyebrow && <p className="mb-2 text-[9px] font-extrabold uppercase tracking-[.2em] text-[#D7B653]">{eyebrow}</p>}
        <h1 className="text-[26px] font-bold leading-tight tracking-[-.03em] text-[#F2F6FC] sm:text-[32px]">{title}</h1>
        {description && <p className="mt-2 max-w-3xl text-[13px] leading-6 text-[#AFC0D4] sm:text-sm">{description}</p>}
      </div>
      {actions && <div className="ml-auto flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-[#395472] bg-[#0B1D33] px-5 py-10 text-center">
      <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-[#806B39] bg-[#40371F] text-lg text-[#E9D08A]">◈</div>
      <p className="text-sm font-semibold text-[#E8EEF7]">{title}</p>
      {description && <p className="mx-auto mt-1.5 max-w-md text-xs leading-5 text-[#8FA2B9]">{description}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}
