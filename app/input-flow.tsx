"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode, type MouseEvent } from "react";

export type InputFlowStep = {
  label: string;
  title: string;
  description: string;
  content: ReactNode;
};

export function InputFlowModal({
  title,
  description,
  steps,
  onClose,
  onSubmit,
  submitLabel = "Simpan data demo",
}: {
  title: string;
  description: string;
  steps: InputFlowStep[];
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  submitLabel?: string;
}) {
  const [activeStep, setActiveStep] = useState(0);
  const contentRef = useRef<HTMLDivElement>(null);
  const current = steps[activeStep];
  const isLast = activeStep === steps.length - 1;
  const dirtyRef = useRef(false);

  function requestClose() {
    if (dirtyRef.current && !window.confirm("Isian belum disimpan. Tutup formulir dan buang perubahan ini?")) return;
    onClose();
  }

  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      requestClose();
    }
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  });

  useEffect(() => {
    contentRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [activeStep]);

  function validateCurrentStep() {
    const fields = contentRef.current?.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
      "input:not([type=file]), select, textarea",
    );
    if (!fields) return true;
    for (const field of fields) {
      if (!field.checkValidity()) {
        field.reportValidity();
        field.focus();
        return false;
      }
    }
    return true;
  }

  function handleNext(event?: MouseEvent<HTMLButtonElement>) {
    event?.preventDefault();
    event?.stopPropagation();
    if (!validateCurrentStep()) return;
    setActiveStep((value) => Math.min(steps.length - 1, value + 1));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validateCurrentStep()) return;
    if (!isLast) {
      handleNext();
      return;
    }
    onSubmit(event);
  }

  return (
    <div className="input-flow-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) requestClose(); }}>
      <section className="input-flow-modal" role="dialog" aria-modal="true" aria-labelledby="input-flow-title">
        <header className="input-flow-header">
          <div>
            <span className="input-flow-eyebrow">FORMULIR TERARAH · DATA SIMULASI</span>
            <h2 id="input-flow-title">{title}</h2>
            <p>{description}</p>
          </div>
          <button type="button" className="input-flow-close" onClick={requestClose} aria-label="Tutup formulir">×</button>
        </header>

        <ol className="input-flow-steps" aria-label="Tahapan pengisian" style={{ gridTemplateColumns: `repeat(${Math.min(steps.length, 3)}, minmax(0, 1fr))` }}>
          {steps.map((step, index) => (
            <li key={step.label} aria-current={index === activeStep ? "step" : undefined} className={index === activeStep ? "is-current" : index < activeStep ? "is-done" : ""}>
              <span>{index < activeStep ? "✓" : index + 1}</span>
              <small>{step.label}</small>
            </li>
          ))}
        </ol>

        <form onSubmit={handleSubmit} onInputCapture={() => { dirtyRef.current = true; }} noValidate>
          <div className="input-flow-step-content" ref={contentRef}>
            <div className="input-flow-step-heading">
              <span>TAHAP {activeStep + 1} DARI {steps.length}</span>
              <h3>{current.title}</h3>
              <p>{current.description}</p>
            </div>
            {current.content}
          </div>
          <footer className="input-flow-footer">
            <div>
              {activeStep > 0 && (
                <button type="button" className="input-flow-back" onClick={() => setActiveStep((value) => Math.max(0, value - 1))}>Kembali</button>
              )}
            </div>
            <div className="input-flow-actions">
              <button type="button" className="input-flow-cancel" onClick={requestClose}>Batal</button>
              {isLast ? (
                <button type="submit" className="input-flow-submit">{submitLabel}</button>
              ) : (
                <button type="button" className="input-flow-next" onClick={(event) => handleNext(event)}>Lanjutkan <span aria-hidden="true">→</span></button>
              )}
            </div>
          </footer>
        </form>
      </section>
    </div>
  );
}

export function InputField({
  label, value, onChange, required = false, type = "text", placeholder, help, min, max, step, autoComplete,
}: {
  label: string; value: string; onChange: (value: string) => void; required?: boolean;
  type?: string; placeholder?: string; help?: string; min?: string; max?: string; step?: string; autoComplete?: string;
}) {
  return (
    <label className="input-flow-field">
      <span>{label}{required && <b> *</b>}</span>
      <input type={type} value={value} onChange={(event) => onChange(event.target.value)} required={required} placeholder={placeholder} min={min} max={max} step={step} autoComplete={autoComplete}/>
      {help && <small>{help}</small>}
    </label>
  );
}

export function InputSelect({
  label, value, onChange, options, required = false, help, placeholder = "Pilih salah satu",
}: {
  label: string; value: string; onChange: (value: string) => void; options: string[];
  required?: boolean; help?: string; placeholder?: string;
}) {
  return (
    <label className="input-flow-field">
      <span>{label}{required && <b> *</b>}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} required={required}>
        <option value="">{placeholder}</option>
        {options.map((option) => <option value={option} key={option}>{option}</option>)}
      </select>
      {help && <small>{help}</small>}
    </label>
  );
}

export function InputTextarea({
  label, value, onChange, required = false, placeholder, help, rows = 4, minLength,
}: {
  label: string; value: string; onChange: (value: string) => void; required?: boolean;
  placeholder?: string; help?: string; rows?: number; minLength?: number;
}) {
  return (
    <label className="input-flow-field">
      <span>{label}{required && <b> *</b>}</span>
      <textarea value={value} onChange={(event) => onChange(event.target.value)} required={required} placeholder={placeholder} rows={rows} minLength={minLength}/>
      {help && <small>{help}</small>}
    </label>
  );
}

export function InputReview({ rows }: { rows: Array<[string, string]> }) {
  return (
    <dl className="input-flow-review">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value.trim() || "Belum diisi"}</dd>
        </div>
      ))}
    </dl>
  );
}
