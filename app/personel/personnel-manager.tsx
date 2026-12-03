"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { signOut } from "@/app/actions/auth";
import { supabase } from "@/lib/supabase";
import { demoDepartments, demoPersonnelRecords } from "@/lib/prototype-data";

type Department = {
  id: string;
  name: string;
};

type PersonnelRecord = {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  position: string | null;
  department_id: string | null;
  status: string | null;
  created_at: string;
  department_name: string | null;
};

type PersonnelValues = {
  full_name: string;
  email: string;
  phone: string;
  position: string;
  department_id: string;
  status: string;
};

type RelatedPersonnel = Omit<PersonnelRecord, "department_name"> & {
  department?: { name: string } | { name: string }[] | null;
};

const memberColumns =
  "id, full_name, email, phone, position, department_id, status, created_at";
const pageSize = 10;

const blankPersonnel: PersonnelValues = {
  full_name: "",
  email: "",
  phone: "",
  position: "",
  department_id: "",
  status: "",
};

function displayValue(value: string | null) {
  return value?.trim() || "—";
}

function normalizePersonnel(
  rows: RelatedPersonnel[],
  departments: Department[]
): PersonnelRecord[] {
  return rows.map((row) => {
    const relatedDepartment = Array.isArray(row.department)
      ? row.department[0]
      : row.department;
    const departmentName =
      relatedDepartment?.name ??
      departments.find((department) => department.id === row.department_id)?.name ??
      null;

    return { ...row, department_name: departmentName };
  });
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta" });
}

export function PersonnelManager({ email }: { email: string }) {
  const [personnel, setPersonnel] = useState<PersonnelRecord[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [demoMode, setDemoMode] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [departmentError, setDepartmentError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [editing, setEditing] = useState<PersonnelRecord | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [viewing, setViewing] = useState<PersonnelRecord | null>(null);

  useEffect(() => {
    let active = true;

    async function loadPersonnel() {
      setLoading(true);
      setLoadError("");
      setDepartmentError("");
      setDemoMode(false);

      try {
        const [departmentResult, joinedResult] = await Promise.all([
          supabase.from("departments").select("id, name").order("name"),
          supabase
            .from("members")
            .select(`${memberColumns}, department:departments(name)`)
            .order("full_name"),
        ]);

        if (!active) return;

        if (departmentResult.error) {
          setDepartments([]);
          setPersonnel([]);
          setDepartmentError(
            `Failed to load departments: ${departmentResult.error.message}`
          );
          setLoadError("Personnel data could not be loaded from Supabase.");
          return;
        }

        if (joinedResult.error && joinedResult.error.code !== "PGRST200") {
          setDepartments((departmentResult.data ?? []) as Department[]);
          setPersonnel([]);
          setLoadError(`Failed to load personnel: ${joinedResult.error.message}`);
          return;
        }

        const loadedDepartments = (departmentResult.data ?? []) as Department[];
        setDepartments(loadedDepartments);

        if (joinedResult.error?.code === "PGRST200") {
          const fallbackResult = await supabase
            .from("members")
            .select(memberColumns)
            .order("full_name");

          if (!active) return;
          if (fallbackResult.error) {
            setDepartments(loadedDepartments);
            setPersonnel([]);
            setLoadError(`Failed to load personnel: ${fallbackResult.error.message}`);
          } else {
            setPersonnel(
              normalizePersonnel(
                (fallbackResult.data ?? []) as RelatedPersonnel[],
                loadedDepartments
              )
            );
          }
        } else {
          setPersonnel(
            normalizePersonnel(
              (joinedResult.data ?? []) as RelatedPersonnel[],
              loadedDepartments
            )
          );
        }
      } catch (error) {
        if (!active) return;
        setDepartments([]);
        setPersonnel([]);
        setLoadError(
          error instanceof Error ? error.message : "Unexpected error loading personnel."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadPersonnel();
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const statuses = Array.from(
    new Set(personnel.map((record) => record.status?.trim()).filter(Boolean))
  ).sort((first, second) => first!.localeCompare(second!));

  const normalizedSearch = search.trim().toLocaleLowerCase();
  const filteredPersonnel = personnel.filter((record) => {
    const matchesSearch =
      !normalizedSearch ||
      [record.full_name, record.email, record.position].some((value) =>
        value?.toLocaleLowerCase().includes(normalizedSearch)
      );

    return (
      matchesSearch &&
      (!departmentFilter || record.department_id === departmentFilter) &&
      (!statusFilter || record.status === statusFilter)
    );
  });
  const pageCount = Math.max(1, Math.ceil(filteredPersonnel.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageRecords = filteredPersonnel.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  function openCreateForm() {
    setNotice("");
    setEditing(null);
    setShowForm(true);
  }

  function openEditForm(record: PersonnelRecord) {
    setNotice("");
    setEditing(record);
    setShowForm(true);
    setViewing(null);
  }

  async function savePersonnel(values: PersonnelValues): Promise<string | null> {
    const payload = {
      full_name: values.full_name.trim(),
      email: values.email.trim() || null,
      phone: values.phone.trim() || null,
      position: values.position.trim() || null,
      department_id: values.department_id || null,
      status: values.status.trim() || null,
    };

    if (demoMode) {
      const department = departments.find((item) => item.id === payload.department_id);
      const demoRecord: PersonnelRecord = {
        id: editing?.id ?? `demo-member-${crypto.randomUUID()}`,
        ...payload,
        created_at: editing?.created_at ?? new Date().toISOString(),
        department_name: department?.name ?? null,
      };
      setPersonnel((current) =>
        editing
          ? current.map((record) => record.id === editing.id ? demoRecord : record)
          : [demoRecord, ...current]
      );
      setNotice("Demo personnel record saved locally for this browser session.");
      setShowForm(false);
      return null;
    }

    const result = editing
      ? await supabase
          .from("members")
          .update(payload)
          .eq("id", editing.id)
          .select("id")
          .maybeSingle()
      : await supabase.from("members").insert(payload).select("id").maybeSingle();

    if (result.error) return result.error.message;
    if (!result.data) return "No record was changed. Check your access and try again.";

    setNotice(editing ? "Personnel record updated." : "Personnel record added.");
    setShowForm(false);
    setReloadKey((key) => key + 1);
    return null;
  }

  async function deletePersonnel(record: PersonnelRecord) {
    const confirmed = window.confirm(
      `Delete the personnel record for ${record.full_name}? This cannot be undone.`
    );
    if (!confirmed) return;

    setNotice("");
    if (demoMode) {
      setPersonnel((current) => current.filter((item) => item.id !== record.id));
      setNotice("Demo personnel record removed from this browser session.");
      setViewing(null);
      return;
    }

    const { data, error } = await supabase
      .from("members")
      .delete()
      .eq("id", record.id)
      .select("id")
      .maybeSingle();

    if (error) {
      setLoadError(`Personnel could not be deleted: ${error.message}`);
      return;
    }
    if (!data) {
      setLoadError("No record was deleted. Check your access and try again.");
      return;
    }

    setLoadError("");
    setNotice("Personnel record deleted.");
    setViewing(null);
    setReloadKey((key) => key + 1);
  }

  return (
    <div className="legacy-module-root flex min-h-screen bg-[#f4f6fa] text-slate-800">
      <aside className="hidden min-h-screen w-[250px] flex-col bg-[#101c35] text-white md:flex">
        <div className="border-b border-white/10 px-7 py-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#f4c542] text-xl font-black text-[#101c35]">
              B
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-wide">BSNPG ONE</h1>
              <p className="text-xs text-slate-400">Management System</p>
            </div>
          </div>
        </div>

        <div className="px-6 pb-3 pt-7 text-[10px] font-bold uppercase tracking-[2px] text-slate-500">
          Main Menu
        </div>
        <nav className="space-y-1 px-3">
          {[
            { name: "Command Center", icon: "◈", href: "/" },
            { name: "Portal Saksi", icon: "⌖", href: "/portal-saksi" },
            { name: "Personel", icon: "♙", href: "/personel" },
            { name: "Organisasi", icon: "♧", href: "/organisasi" },
            { name: "BSNPG Academy", icon: "▣", href: "/academy" },
            { name: "Kegiatan", icon: "◷", href: "/kegiatan" },
            { name: "Laporan", icon: "▤", href: "/laporan" },
            { name: "Dokumen", icon: "▱", href: "/dokumen" },
          ].map((item) => {
            const className = `flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${
              item.name === "Personel"
                ? "bg-[#f4c542] font-semibold text-[#101c35]"
                : "text-slate-300 hover:bg-white/5"
            }`;

            return (
              <Link
                key={item.name}
                href={item.href}
                className={className}
              >
                <span className="w-6 text-lg">{item.icon}</span>
                {item.name}
              </Link>
            );
          })}
        </nav>

        <div className="px-6 pb-3 pt-8 text-[10px] font-bold uppercase tracking-[2px] text-slate-500">
          System
        </div>
        <nav className="px-3">
          <Link
            href="/ai-assistant"
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-300 hover:bg-white/5"
          >
            <span className="w-6 text-lg">✦</span>
            AI Assistant
          </Link>
        </nav>

        <div className="mt-auto p-5">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <div className="mb-2 text-xs text-slate-400">BSNPG ONE</div>
            <div className="text-sm font-semibold">Organizational Platform</div>
            <div className="mt-2 text-xs text-slate-500">Integrated Management</div>
          </div>
        </div>
      </aside>

      <main className="min-w-0 flex-1">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-5 md:px-10">
          <div>
            <p className="mb-1 text-xs text-slate-400">BSNPG DKI Jakarta</p>
            <h2 className="text-xl font-bold">Personel</h2>
          </div>
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="hidden items-center gap-3 sm:flex">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#101c35] font-bold text-white">
                {email ? email[0].toUpperCase() : "U"}
              </div>
              <div className="hidden lg:block">
                <p className="text-sm font-semibold">Signed in</p>
                <p className="text-xs text-slate-400">{email}</p>
              </div>
            </div>
            <form action={signOut}>
              <button
                type="submit"
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
              >
                Sign out
              </button>
            </form>
          </div>
        </header>

        <div className="mx-auto max-w-[1600px] p-5 md:p-10">
          <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="mb-2 text-sm text-slate-500">People &amp; Organization</p>
              <h1 className="text-3xl font-bold tracking-tight">Personel Management</h1>
              <p className="mt-2 text-sm text-slate-500">
                Manage personnel records and organizational assignments.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
                <p className="text-xs text-slate-500">Personnel total</p>
                <p className="text-xl font-bold text-[#101c35]">
                            {loading ? "…" : personnel.length.toLocaleString("id-ID")}
                </p>
              </div>
              <button
                type="button"
                onClick={openCreateForm}
                className="rounded-xl bg-[#101c35] px-4 py-3 text-sm font-medium text-white transition hover:bg-[#1b2d50]"
              >
                + Add Personnel
              </button>
            </div>
          </div>

          {demoMode && (
            <div role="status" className="mb-5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
              <span className="font-semibold">MODE DEMO.</span> Data personel contoh ditampilkan karena database belum dapat dibaca. Tambah/edit/hapus hanya mengubah sesi browser ini, bukan Supabase.
            </div>
          )}
          {notice && (
            <div role="status" className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              {notice}
            </div>
          )}
          {loadError && (
            <div role="alert" className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {loadError}
            </div>
          )}
          {departmentError && (
            <div role="alert" className="mb-5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              {departmentError}
            </div>
          )}

          <section className="mb-5 border-y border-slate-200 bg-white px-4 py-4 md:px-5">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(220px,1fr)_220px_180px]">
              <label className="relative block">
                <span className="sr-only">Search personnel</span>
                <input
                  type="search"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Search name, email or position"
                  className="w-full rounded-lg border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-[#a67c00] focus:ring-2 focus:ring-[#f4c542]/25"
                />
              </label>
              <label>
                <span className="sr-only">Filter by department</span>
                <select
                  value={departmentFilter}
                  onChange={(event) => {
                    setDepartmentFilter(event.target.value);
                    setPage(1);
                  }}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-[#a67c00]"
                >
                  <option value="">All departments</option>
                  {departments.map((department) => (
                    <option key={department.id} value={department.id}>
                      {department.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className="sr-only">Filter by status</span>
                <select
                  value={statusFilter}
                  onChange={(event) => {
                    setStatusFilter(event.target.value);
                    setPage(1);
                  }}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-[#a67c00]"
                >
                  <option value="">All statuses</option>
                  {statuses.map((status) => (
                    <option key={status} value={status ?? ""}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </section>

          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            {loading ? (
              <div className="px-6 py-16 text-center text-sm text-slate-500">
                Loading personnel…
              </div>
            ) : loadError && personnel.length === 0 ? (
              <div className="px-6 py-16 text-center text-sm text-slate-600">
                Personnel records are unavailable. Resolve the access issue and reload the page.
              </div>
            ) : filteredPersonnel.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <h2 className="font-semibold text-slate-800">
                  {personnel.length === 0 ? "No personnel records yet" : "No matching personnel"}
                </h2>
                <p className="mt-2 text-sm text-slate-500">
                  {personnel.length === 0
                    ? "Add a personnel record to get started."
                    : "Try changing your search or filters."}
                </p>
                {personnel.length === 0 && (
                  <button
                    type="button"
                    onClick={openCreateForm}
                    className="mt-5 rounded-lg bg-[#101c35] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1b2d50]"
                  >
                    + Add Personnel
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[980px] text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="px-5 py-3 font-semibold">Full name</th>
                        <th className="px-5 py-3 font-semibold">Position</th>
                        <th className="px-5 py-3 font-semibold">Department</th>
                        <th className="px-5 py-3 font-semibold">Email</th>
                        <th className="px-5 py-3 font-semibold">Phone</th>
                        <th className="px-5 py-3 font-semibold">Status</th>
                        <th className="px-5 py-3 font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {pageRecords.map((record) => (
                        <tr key={record.id} className="align-middle hover:bg-slate-50/70">
                          <td className="px-5 py-4 font-medium text-slate-800">
                            {record.full_name}
                          </td>
                          <td className="px-5 py-4 text-slate-600">
                            {displayValue(record.position)}
                          </td>
                          <td className="px-5 py-4 text-slate-600">
                            {record.department_name ?? "—"}
                          </td>
                          <td className="px-5 py-4 text-slate-600">
                            {displayValue(record.email)}
                          </td>
                          <td className="px-5 py-4 text-slate-600">
                            {displayValue(record.phone)}
                          </td>
                          <td className="px-5 py-4">
                            <span className="inline-flex rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700">
                              {displayValue(record.status)}
                            </span>
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => setViewing(record)}
                                className="text-sm font-medium text-[#42536f] hover:text-[#101c35]"
                              >
                                Details
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditForm(record)}
                                className="text-sm font-medium text-[#8a6800] hover:text-[#5f4900]"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => void deletePersonnel(record)}
                                className="text-sm font-medium text-red-700 hover:text-red-900"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
                  <p>
                    Showing {(currentPage - 1) * pageSize + 1}–
                    {Math.min(currentPage * pageSize, filteredPersonnel.length)} of {filteredPersonnel.length}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={currentPage === 1}
                      onClick={() => setPage((value) => Math.max(1, value - 1))}
                      className="rounded-lg border border-slate-200 px-3 py-2 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <span className="min-w-16 text-center">
                      {currentPage} / {pageCount}
                    </span>
                    <button
                      type="button"
                      disabled={currentPage === pageCount}
                      onClick={() => setPage((value) => Math.min(pageCount, value + 1))}
                      className="rounded-lg border border-slate-200 px-3 py-2 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </>
            )}
          </section>
        </div>
      </main>

      {showForm && (
        <PersonnelForm
          key={editing?.id ?? "new"}
          record={editing}
          departments={departments}
          departmentError={departmentError}
          onClose={() => setShowForm(false)}
          onSave={savePersonnel}
        />
      )}

      {viewing && (
        <PersonnelDetails
          record={viewing}
          onClose={() => setViewing(null)}
          onEdit={() => openEditForm(viewing)}
          onDelete={() => void deletePersonnel(viewing)}
        />
      )}
    </div>
  );
}

function PersonnelForm({
  record,
  departments,
  departmentError,
  onClose,
  onSave,
}: {
  record: PersonnelRecord | null;
  departments: Department[];
  departmentError: string;
  onClose: () => void;
  onSave: (values: PersonnelValues) => Promise<string | null>;
}) {
  const [values, setValues] = useState<PersonnelValues>(() =>
    record
      ? {
          full_name: record.full_name,
          email: record.email ?? "",
          phone: record.phone ?? "",
          position: record.position ?? "",
          department_id: record.department_id ?? "",
          status: record.status ?? "",
        }
      : blankPersonnel
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const message = await onSave(values);
      if (message) setError(message);
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : "Unable to save personnel."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="personnel-form-title"
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-xl"
      >
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-5">
          <div>
            <h2 id="personnel-form-title" className="text-lg font-bold text-[#101c35]">
              {record ? "Edit personnel" : "Add personnel"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Enter the personnel record details.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close form"
            className="rounded-lg px-2 py-1 text-xl text-slate-500 hover:bg-slate-100"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 px-6 py-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="sm:col-span-2">
              <span className="mb-2 block text-sm font-medium text-slate-700">
                Full name <span className="text-red-700">*</span>
              </span>
              <input
                required
                maxLength={200}
                value={values.full_name}
                onChange={(event) =>
                  setValues((current) => ({ ...current, full_name: event.target.value }))
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#a67c00]"
              />
            </label>
            <label>
              <span className="mb-2 block text-sm font-medium text-slate-700">Email</span>
              <input
                type="email"
                maxLength={320}
                value={values.email}
                onChange={(event) =>
                  setValues((current) => ({ ...current, email: event.target.value }))
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#a67c00]"
              />
            </label>
            <label>
              <span className="mb-2 block text-sm font-medium text-slate-700">Phone</span>
              <input
                type="tel"
                maxLength={40}
                value={values.phone}
                onChange={(event) =>
                  setValues((current) => ({ ...current, phone: event.target.value }))
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#a67c00]"
              />
            </label>
            <label>
              <span className="mb-2 block text-sm font-medium text-slate-700">Position</span>
              <input
                maxLength={160}
                value={values.position}
                onChange={(event) =>
                  setValues((current) => ({ ...current, position: event.target.value }))
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#a67c00]"
              />
            </label>
            <label>
              <span className="mb-2 block text-sm font-medium text-slate-700">Department</span>
              <select
                value={values.department_id}
                onChange={(event) =>
                  setValues((current) => ({ ...current, department_id: event.target.value }))
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#a67c00]"
              >
                <option value="">No department</option>
                {departments.map((department) => (
                  <option key={department.id} value={department.id}>
                    {department.name}
                  </option>
                ))}
              </select>
              {departmentError && (
                <span className="mt-1 block text-xs text-amber-800">
                  Department list could not be loaded.
                </span>
              )}
            </label>
            <label className="sm:col-span-2">
              <span className="mb-2 block text-sm font-medium text-slate-700">Status</span>
              <input
                value={values.status}
                onChange={(event) =>
                  setValues((current) => ({ ...current, status: event.target.value }))
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#a67c00]"
              />
              <span className="mt-1 block text-xs text-slate-500">
                Enter a status value used by your organization.
              </span>
            </label>
          </div>

          {error && (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#101c35] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1b2d50] disabled:opacity-60"
            >
              {saving ? "Saving…" : record ? "Save changes" : "Add personnel"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

function PersonnelDetails({
  record,
  onClose,
  onEdit,
  onDelete,
}: {
  record: PersonnelRecord;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const fields = [
    ["Full name", record.full_name],
    ["Position", record.position],
    ["Department", record.department_name],
    ["Email", record.email],
    ["Phone", record.phone],
    ["Status", record.status],
    ["Created", formatDate(record.created_at)],
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="personnel-detail-title"
        className="w-full max-w-xl rounded-xl bg-white shadow-xl"
      >
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#8a6800]">
              Personnel record
            </p>
            <h2 id="personnel-detail-title" className="mt-1 text-lg font-bold text-[#101c35]">
              {record.full_name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="rounded-lg px-2 py-1 text-xl text-slate-500 hover:bg-slate-100"
          >
            ×
          </button>
        </div>
        <dl className="grid grid-cols-1 gap-x-6 gap-y-5 px-6 py-6 sm:grid-cols-2">
          {fields.map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs text-slate-500">{label}</dt>
              <dd className="mt-1 break-words text-sm font-medium text-slate-800">
                {displayValue(value)}
              </dd>
            </div>
          ))}
        </dl>
        <div className="flex justify-end gap-3 border-t border-slate-100 px-6 py-4">
          <button
            type="button"
            onClick={onDelete}
            className="mr-auto rounded-lg px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
          >
            Delete
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Close
          </button>
          <button
            type="button"
            onClick={onEdit}
            className="rounded-lg bg-[#101c35] px-4 py-2 text-sm font-medium text-white hover:bg-[#1b2d50]"
          >
            Edit
          </button>
        </div>
      </section>
    </div>
  );
}