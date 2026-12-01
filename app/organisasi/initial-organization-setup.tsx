"use client";

import { useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  additionalOrganizationUnits,
  coreLeadershipPositions,
  organizationBureaus,
  proposedBureauCount,
  proposedSectionCount,
} from "@/lib/organization-structure";

type ExistingDepartment = {
  id: string;
  name: string;
  parent_id: string | null;
};

type SetupReport = {
  created: number;
  reused: number;
  renamed: number;
  reparented: number;
  errors: string[];
  warnings: string[];
};

type Props = {
  departments: ExistingDepartment[];
  parentColumnAvailable: boolean;
  parentColumnMissing: boolean;
  demoMode: boolean;
  onInitialized: (demoUnits?: ExistingDepartment[]) => void;
};

function normalizedName(name: string) {
  return name.trim().normalize("NFC").toLocaleLowerCase("id-ID");
}

function findByName(departments: ExistingDepartment[], name: string) {
  const expected = normalizedName(name);
  return departments.find((department) => normalizedName(department.name) === expected);
}

export function InitialOrganizationSetup({
  departments,
  parentColumnAvailable,
  parentColumnMissing,
  demoMode,
  onInitialized,
}: Props) {
  const [running, setRunning] = useState(false);
  const [report, setReport] = useState<SetupReport | null>(null);

  const preview = useMemo(() => {
    let existing = 0;
    let missing = 0;
    const matches = new Map<string, ExistingDepartment>();

    for (const bureau of organizationBureaus) {
      const legacyNames = "legacyNames" in bureau ? bureau.legacyNames : [];
      const current =
        findByName(departments, bureau.name) ??
        legacyNames.map((name) => findByName(departments, name)).find(Boolean);
      if (current) {
        existing += 1;
        matches.set(bureau.name, current);
      } else {
        missing += 1;
      }

      for (const section of bureau.sections) {
        if (findByName(departments, section)) existing += 1;
        else missing += 1;
      }
    }

    for (const unit of additionalOrganizationUnits) {
      if (findByName(departments, unit)) existing += 1;
      else missing += 1;
    }

    return { existing, missing, matches };
  }, [departments]);

  async function initializeStructure() {
    if (!demoMode && !parentColumnAvailable) return;

    const confirmed = window.confirm(
      demoMode
        ? "Create this organization structure in local demo state only? No Supabase data will be changed."
        : "Initialize the proposed structure? Existing matching units will be reused, and Biro Humas may be renamed in place. No personnel will be created or deleted."
    );
    if (!confirmed) return;

    setRunning(true);
    const nextReport: SetupReport = {
      created: 0,
      reused: 0,
      renamed: 0,
      reparented: 0,
      errors: [],
      warnings: [],
    };

    try {
      if (demoMode) {
        const working = departments.map((department) => ({ ...department }));

        function ensureDemoUnit(
          name: string,
          parentId: string | null,
          legacyNames: readonly string[] = [],
          preserveParent = false
        ) {
          let current = findByName(working, name);
          let legacyMatch = false;
          if (!current) {
            current = legacyNames.map((legacyName) => findByName(working, legacyName)).find(Boolean);
            legacyMatch = Boolean(current);
          }

          if (current) {
            nextReport.reused += 1;
            if (legacyMatch) {
              current.name = name;
              nextReport.reused -= 1;
              nextReport.renamed += 1;
            }
            if (!preserveParent && current.parent_id !== parentId) {
              current.parent_id = parentId;
              nextReport.reparented += 1;
            }
            return current;
          }

          const created: ExistingDepartment = {
            id: `demo-setup-${normalizedName(name).replace(/[^a-z0-9]+/g, "-")}`,
            name,
            parent_id: parentId,
          };
          working.push(created);
          nextReport.created += 1;
          return created;
        }

        for (const bureau of organizationBureaus) {
          const legacyNames = "legacyNames" in bureau ? bureau.legacyNames : [];
          const existsByTargetName = Boolean(findByName(working, bureau.name));
          const bureauRecord = ensureDemoUnit(
            bureau.name,
            null,
            legacyNames,
            Boolean(!existsByTargetName && legacyNames.some((name) => findByName(working, name)))
          );
          for (const section of bureau.sections) ensureDemoUnit(section, bureauRecord.id);
        }
        for (const unit of additionalOrganizationUnits) ensureDemoUnit(unit, null);

        if (nextReport.renamed) {
          nextReport.warnings.push("Demo Biro Humas was renamed locally; no database ID or relationship was changed.");
        }
        nextReport.warnings.push("Demo structure exists only in this browser session and will reset on reload.");
        setReport(nextReport);
        onInitialized(working);
        return;
      }

      const { data: currentRows, error: loadError } = await supabase
        .from("departments")
        .select("id, name, parent_id");

      if (loadError) {
        nextReport.errors.push(`Could not inspect current units: ${loadError.message}`);
        setReport(nextReport);
        return;
      }

      const working = (currentRows ?? []) as ExistingDepartment[];
      let failed = false;

      async function ensureUnit(
        name: string,
        parentId: string | null,
        legacyNames: readonly string[] = [],
        preserveLegacyParent = false
      ): Promise<ExistingDepartment | null> {
        let current = findByName(working, name);
        let usedLegacy = false;

        if (!current) {
          for (const legacyName of legacyNames) {
            current = findByName(working, legacyName);
            if (current) {
              usedLegacy = true;
              break;
            }
          }
        }

        if (current) {
          nextReport.reused += 1;
          if (usedLegacy) {
            const { data, error } = await supabase
              .from("departments")
              .update({ name })
              .eq("id", current.id)
              .select("id, name, parent_id")
              .maybeSingle();

            if (error || !data) {
              nextReport.errors.push(
                `Could not rename ${current.name} to ${name}: ${
                  error?.message ?? "record was not returned"
                }`
              );
              failed = true;
              return null;
            }

            nextReport.reused -= 1;
            nextReport.renamed += 1;
            const renamed = data as ExistingDepartment;
            Object.assign(current, renamed);
            current = renamed;
          }

          if (!preserveLegacyParent && current.parent_id !== parentId) {
            const { data, error } = await supabase
              .from("departments")
              .update({ parent_id: parentId })
              .eq("id", current.id)
              .select("id, name, parent_id")
              .maybeSingle();

            if (error || !data) {
              nextReport.errors.push(
                `Could not set the parent for ${name}: ${
                  error?.message ?? "record was not returned"
                }`
              );
              failed = true;
              return null;
            }

            nextReport.reparented += 1;
            const updated = data as ExistingDepartment;
            Object.assign(current, updated);
            current = updated;
          }

          return current;
        }

        const { data, error } = await supabase
          .from("departments")
          .insert({ name, parent_id: parentId })
          .select("id, name, parent_id")
          .maybeSingle();

        if (error || !data) {
          nextReport.errors.push(
            `Could not create ${name}: ${error?.message ?? "record was not returned"}`
          );
          failed = true;
          return null;
        }

        const created = data as ExistingDepartment;
        working.push(created);
        nextReport.created += 1;
        return created;
      }

      for (const bureau of organizationBureaus) {
        const legacyNames = "legacyNames" in bureau ? bureau.legacyNames : [];
        const existingBureau = findByName(working, bureau.name);
        const existingLegacyBureau = legacyNames
          .map((name) => findByName(working, name))
          .find(Boolean);
        const bureauRecord = await ensureUnit(
          bureau.name,
          null,
          legacyNames,
          Boolean(existingLegacyBureau && !existingBureau)
        );
        if (!bureauRecord || failed) break;

        for (const sectionName of bureau.sections) {
          const section = await ensureUnit(sectionName, bureauRecord.id);
          if (!section || failed) break;
        }
        if (failed) break;
      }

      if (!failed) {
        for (const unitName of additionalOrganizationUnits) {
          const unit = await ensureUnit(unitName, null);
          if (!unit || failed) break;
        }
      }

      if (nextReport.renamed > 0) {
        nextReport.warnings.push(
          "Biro Humas was renamed in place; its existing ID and relationships were preserved."
        );
      }
      if (nextReport.errors.length > 0) {
        nextReport.warnings.push(
          "No existing rows were deleted. The operation stopped at the first failure; run it again after resolving the error to resume without duplicating matching units."
        );
      }

      setReport(nextReport);
      onInitialized();
    } catch (error) {
      nextReport.errors.push(
        error instanceof Error ? error.message : "Unexpected initialization error."
      );
      nextReport.warnings.push(
        "Previously completed operations were retained. Run setup again after resolving the error; matching units will be reused."
      );
      setReport(nextReport);
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <h2 className="text-xl font-bold text-[#101c35]">Initial Organization Setup</h2>
          <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-500">
            Review the official baseline before creating or aligning organization units. Existing
            names are matched first; personnel records are never created or deleted.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void initializeStructure()}
          disabled={running || (!demoMode && !parentColumnAvailable)}
          className="shrink-0 rounded-xl bg-[#101c35] px-4 py-3 text-sm font-medium text-white transition hover:bg-[#1b2d50] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {running ? "Initializing…" : demoMode ? "Simulate initialization" : "Initialize structure"}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Summary label="Bureaus" value={proposedBureauCount} />
        <Summary label="Sections" value={proposedSectionCount} />
        <Summary label="Additional units" value={additionalOrganizationUnits.length} />
        <Summary label="Leadership positions" value={coreLeadershipPositions.length} />
      </div>

      {!parentColumnAvailable && (
        <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950">
          {parentColumnMissing ? (
            <>
              The current database is missing <code>departments.parent_id</code>. The structure
              can be previewed, but initialization is disabled because its hierarchy cannot be
              persisted safely. Add the self-referencing parent column before initializing.
            </>
          ) : (
            <>
              The app could not verify access to <code>departments.parent_id</code>. Initialization
              is disabled until the authenticated session can inspect organization units and this
              column.
            </>
          )}
        </div>
      )}

      {demoMode && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          Demo simulation only. The official hierarchy is applied to local page state and is never sent to Supabase.
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(280px,0.8fr)]">
        <section className="rounded-xl border border-slate-200 bg-white p-5 md:p-6">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h3 className="font-bold text-slate-900">Structure preview</h3>
              <p className="mt-1 text-sm text-slate-500">
                Leadership positions are shown separately and are not inserted as departments.
              </p>
            </div>
            <p className="text-sm text-slate-500">
              {preview.missing} to add · {preview.existing} already present
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4">
            <div className="mb-4 rounded-lg border border-[#f4c542]/60 bg-[#fffdf5] px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#8a6800]">
                Core leadership positions · not departments
              </p>
              <p className="mt-2 text-sm leading-6 text-slate-700">
                {coreLeadershipPositions.join(" · ")}
              </p>
            </div>

            <div className="rounded-lg border border-slate-300 bg-slate-100 p-3">
              <p className="mb-3 rounded-md bg-[#101c35] px-4 py-2 text-sm font-semibold text-white">
                Organization
              </p>
              <div className="space-y-3">
              {organizationBureaus.map((bureau) => {
                const match = preview.matches.get(bureau.name);
                const reusedLegacy = match && match.name !== bureau.name;

                return (
                  <div key={bureau.name} className="rounded-lg border border-slate-200 bg-white">
                    <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                      <p className="font-semibold text-[#101c35]">{bureau.name}</p>
                      <StatusTag
                        existing={Boolean(match)}
                        label={reusedLegacy ? `Reuse and rename: ${match.name}` : undefined}
                      />
                    </div>
                    <ul className="space-y-2 border-t border-slate-100 px-4 py-3">
                      {bureau.sections.map((section) => {
                        const exists = Boolean(findByName(departments, section));
                        return (
                          <li
                            key={section}
                            className="flex items-start justify-between gap-3 pl-4 text-sm text-slate-700"
                          >
                            <span className="flex gap-2">
                              <span className="text-slate-400">└</span>
                              {section}
                            </span>
                            <StatusTag existing={exists} />
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}

              {additionalOrganizationUnits.map((unit) => (
                <div
                  key={unit}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3"
                >
                  <p className="font-semibold text-[#101c35]">{unit}</p>
                  <StatusTag existing={Boolean(findByName(departments, unit))} />
                </div>
              ))}
              </div>
            </div>
          </div>
        </section>

        <aside className="space-y-5">
          <section className="rounded-xl border border-slate-200 bg-white p-5 md:p-6">
            <h3 className="font-bold text-slate-900">Existing unit matches</h3>
            <p className="mt-1 text-sm text-slate-500">
              The preview compares names without regard to surrounding whitespace or case.
            </p>
            <div className="mt-4 space-y-3 text-sm">
              {organizationBureaus.map((bureau) => {
                const match = preview.matches.get(bureau.name);
                return (
                  <div key={bureau.name} className="flex items-start justify-between gap-3">
                    <span className="text-slate-700">{bureau.name}</span>
                    <span className="text-right text-slate-500">
                      {match ? `${match.name} · ID preserved` : "Will be created"}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 md:p-6">
            <h3 className="font-bold text-slate-900">How initialization works</h3>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-600">
              <li>Existing units are reused by normalized name; duplicate names are not inserted.</li>
              <li>Biro Humas is renamed in place only when the target name does not already exist.</li>
              <li>Only department names and parent relationships are written.</li>
              <li>Leadership positions remain positions and are not inserted as departments.</li>
              <li>On partial failure, completed work remains and another run resumes by matching names.</li>
            </ul>
            <p className="mt-4 border-t border-slate-100 pt-4 text-xs leading-5 text-slate-500">
              RLS applies to every read and write. The session must be allowed to select, insert,
              update, and set department parent relationships for this operation.
            </p>
          </section>
        </aside>
      </div>

      {report && (
        <section
          role={report.errors.length ? "alert" : "status"}
          className={`rounded-xl border p-5 ${
            report.errors.length
              ? "border-red-200 bg-red-50 text-red-900"
              : "border-emerald-200 bg-emerald-50 text-emerald-900"
          }`}
        >
          <h3 className="font-bold">
            {report.errors.length ? "Initialization stopped" : "Organization structure initialized"}
          </h3>
          <p className="mt-2 text-sm">
            Created {report.created} · reused {report.reused} · renamed {report.renamed} ·
            updated parent links {report.reparented}
          </p>
          {report.errors.map((error) => (
            <p key={error} className="mt-2 text-sm">{error}</p>
          ))}
          {report.warnings.map((warning) => (
            <p key={warning} className="mt-2 text-sm">{warning}</p>
          ))}
        </section>
      )}
    </div>
  );
}

function Summary({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-4 py-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 text-xl font-bold text-[#101c35]">{value}</p>
    </div>
  );
}

function StatusTag({ existing, label }: { existing: boolean; label?: string }) {
  return (
    <span
      className={`shrink-0 rounded-full px-2.5 py-1 text-xs ${
        existing
          ? "bg-emerald-50 text-emerald-800"
          : "bg-slate-100 text-slate-600"
      }`}
    >
      {label ?? (existing ? "Existing" : "New")}
    </span>
  );
}