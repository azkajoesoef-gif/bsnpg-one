"use client";

import type {
  ButtonHTMLAttributes,
  HTMLAttributes,
  ReactNode,
} from "react";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

const buttonVariants: Record<ButtonVariant, string> = {
  primary: "border border-[#10213d] bg-[#10213d] text-white shadow-sm hover:bg-[#193456] hover:border-[#193456]",
  secondary: "border border-[#E3E8EF] bg-white text-[#17243A] hover:bg-[#F8FAFC] hover:border-[#C9D2DE]",
  ghost: "border border-transparent bg-transparent text-[#617086] hover:bg-[#F1F5F9] hover:text-[#17243A]",
  danger: "border border-[#FECACA] bg-[#FEF2F2] text-[#B42318] hover:bg-[#FEE2E2]",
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
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
}) {
  return (
    <button
      type={type}
      className={[
        "inline-flex items-center justify-center gap-2 font-semibold transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8912B] focus-visible:ring-offset-2",
        "disabled:pointer-events-none disabled:opacity-50",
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
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  tone?: "neutral" | "success" | "danger";
}) {
  const tones = {
    neutral: "border-[#E3E8EF] bg-white text-[#475569] hover:bg-[#F8FAFC]",
    success: "border-[#BBF7D0] bg-[#ECFDF3] text-[#166534] hover:bg-[#DCFCE7]",
    danger: "border-[#FECACA] bg-[#FEF2F2] text-[#B42318] hover:bg-[#FEE2E2]",
  };
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      className={[
        "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8912B] focus-visible:ring-offset-2",
        tones[tone],
        className,
      ].join(" ")}
      {...props}
    />
  );
}

const statusTones: Record<string, string> = {
  "Aktif": "bg-[#ECFDF3] text-[#166534] ring-[#BBF7D0]",
  "Selesai": "bg-[#ECFDF3] text-[#166534] ring-[#BBF7D0]",
  "Aktif di TPS": "bg-[#ECFDF3] text-[#166534] ring-[#BBF7D0]",
  "Terverifikasi": "bg-[#EFF8FF] text-[#075985] ring-[#BAE6FD]",
  "Diterima": "bg-[#EFF8FF] text-[#075985] ring-[#BAE6FD]",
  "Berlangsung": "bg-[#EFF8FF] text-[#075985] ring-[#BAE6FD]",
  "Ditinjau": "bg-[#FFFAEB] text-[#92400E] ring-[#FDE68A]",
  "Perlu verifikasi": "bg-[#FFFAEB] text-[#92400E] ring-[#FDE68A]",
  "Perlu informasi": "bg-[#FFF4ED] text-[#9A3412] ring-[#FED7AA]",
  "Ditindaklanjuti": "bg-[#F5F0FF] text-[#6B21A8] ring-[#DDD6FE]",
  "Ditugaskan": "bg-[#F5F0FF] text-[#6B21A8] ring-[#DDD6FE]",
  "Tinggi": "bg-[#FFF4ED] text-[#9A3412] ring-[#FED7AA]",
  "Mendesak": "bg-[#FEF2F2] text-[#B42318] ring-[#FECACA]",
  "Draft": "bg-[#F1F5F9] text-[#475569] ring-[#E2E8F0]",
  "Direncanakan": "bg-[#F1F5F9] text-[#475569] ring-[#E2E8F0]",
  "Belum check-in": "bg-[#F1F5F9] text-[#475569] ring-[#E2E8F0]",
  "Nonaktif": "bg-[#F1F5F9] text-[#475569] ring-[#E2E8F0]",
  "Cuti": "bg-[#EFF8FF] text-[#075985] ring-[#BAE6FD]",
};

export function StatusBadge({
  status,
  className = "",
}: {
  status: string;
  className?: string;
}) {
  return (
    <span
      className={[
        "inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1",
        "text-[10px] font-semibold leading-4 ring-1 ring-inset",
        statusTones[status] || "bg-[#F1F5F9] text-[#475569] ring-[#E2E8F0]",
        className,
      ].join(" ")}
    >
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
    navy: "bg-[#EEF2F7] text-[#193456]",
    blue: "bg-[#EFF8FF] text-[#075985]",
    violet: "bg-[#F5F0FF] text-[#6B21A8]",
    green: "bg-[#ECFDF3] text-[#166534]",
    gold: "bg-[#FBF7E9] text-[#8A6B1D]",
  };
  return (
    <article
      className={[
        "min-w-0 rounded-[14px] border border-[#E3E8EF] bg-white p-3.5 sm:p-4",
        "shadow-[0_1px_2px_rgba(15,23,42,0.025)]",
        className,
      ].join(" ")}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-medium leading-snug text-[#617086] sm:text-xs">{label}</p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums tracking-tight text-[#17243A] sm:text-[28px]">
            {value}
          </p>
          {detail && <p className="mt-1 text-[10px] leading-snug text-[#8995A6] sm:text-[11px]">{detail}</p>}
        </div>
        {icon && (
          <span className={"flex h-9 w-9 shrink-0 items-center justify-center rounded-xl " + iconTones[tone]}>
            {icon}
          </span>
        )}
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
        "min-w-0 overflow-hidden rounded-[16px] border border-[#E3E8EF] bg-white",
        "shadow-[0_1px_3px_rgba(15,23,42,0.025)]",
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
    <div className={["flex min-w-0 flex-wrap items-start justify-between gap-3", className].join(" ")}>
      <div className="min-w-0 flex-1">
        {eyebrow && (
          <p className="mb-1 text-[10px] font-bold uppercase tracking-[.16em] text-[#8A6B1D]">
            {eyebrow}
          </p>
        )}
        <h1 className="text-[25px] font-bold leading-tight tracking-[-.025em] text-[#17243A] sm:text-[30px]">
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 max-w-3xl text-[13px] leading-5 text-[#617086] sm:text-sm">
            {description}
          </p>
        )}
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
    <div className="rounded-xl border border-dashed border-[#D8E0EA] bg-[#F8FAFC] px-5 py-10 text-center">
      <p className="text-sm font-semibold text-[#344256]">{title}</p>
      {description && <p className="mx-auto mt-1.5 max-w-md text-xs leading-5 text-[#8995A6]">{description}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}
