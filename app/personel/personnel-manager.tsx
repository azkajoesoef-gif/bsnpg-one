"use client";

import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";
import { demoDepartments, demoPersonnelRecords } from "@/lib/prototype-data";
import { Button, EmptyState, MetricCard, PageHeader, SectionCard, StatusBadge } from "@/components/ui";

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

export function PersonnelManager() {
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

  const recordsUnavailable = !loading && personnel.length === 0 && Boolean(loadError);
  const metricValue = (value: number) => loading ? "…" : recordsUnavailable ? "—" : value.toLocaleString("id-ID");
  const activeCount = personnel.filter((record) => /^(aktif|active)$/i.test(record.status?.trim() ?? "")).length;
  const assignedCount = personnel.filter((record) => Boolean(record.department_id)).length;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="MANAJEMEN · SUMBER DAYA"
        title="Personel"
        description="Direktori personel, penempatan unit kerja, dan status administrasi."
        actions={<Button onClick={openCreateForm}>＋ Tambah personel</Button>}
      />

      {demoMode && (
        <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <strong>MODE UJI ·</strong> Data contoh ditampilkan. Tambah, edit, dan hapus hanya mengubah sesi browser ini, bukan Supabase.
        </div>
      )}
      {notice && (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </div>
      )}
      {loadError && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {loadError}
        </div>
      )}
      {departmentError && (
        <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {departmentError}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <MetricCard label="Total personel" value={metricValue(personnel.length)} detail="Catatan yang dapat diakses" tone="navy" />
        <MetricCard label="Terhubung ke unit" value={metricValue(assignedCount)} detail="Memiliki penempatan unit kerja" tone="blue" />
        <MetricCard label="Status aktif" value={metricValue(activeCount)} detail="Status aktif/active" tone="green" />
        <MetricCard label="Hasil pencarian" value={metricValue(filteredPersonnel.length)} detail="Sesuai filter saat ini" tone="gold" />
      </div>

      <SectionCard className="p-3 sm:p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_220px_190px]">
          <label className="block">
            <span className="sr-only">Cari personel</span>
            <input
              type="search"
              value={search}
              onChange={(event) => { setSearch(event.target.value); setPage(1); }}
              placeholder="Cari nama, email, atau jabatan…"
              className="w-full rounded-[10px] border border-[#E3E8EF] bg-white px-3.5 py-2.5 text-sm text-[#17243A] outline-none transition placeholder:text-[#8995A6] focus:border-[#B8912B] focus:ring-2 focus:ring-[#FBF7E9]"
            />
          </label>
          <label className="block">
            <span className="sr-only">Filter unit kerja</span>
            <select
              value={departmentFilter}
              onChange={(event) => { setDepartmentFilter(event.target.value); setPage(1); }}
              className="w-full rounded-[10px] border border-[#E3E8EF] bg-white px-3 py-2.5 text-sm text-[#17243A] outline-none focus:border-[#B8912B]"
            >
              <option value="">Semua unit kerja</option>
              {departments.map((department) => <option key={department.id} value={department.id}>{department.name}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="sr-only">Filter status</span>
            <select
              value={statusFilter}
              onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}
              className="w-full rounded-[10px] border border-[#E3E8EF] bg-white px-3 py-2.5 text-sm text-[#17243A] outline-none focus:border-[#B8912B]"
            >
              <option value="">Semua status</option>
              {statuses.map((status) => <option key={status} value={status ?? ""}>{status}</option>)}
            </select>
          </label>
        </div>
        {(search || departmentFilter || statusFilter) && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E3E8EF] pt-3">
            <p className="text-xs text-[#617086]">{filteredPersonnel.length.toLocaleString("id-ID")} hasil ditemukan</p>
            <Button variant="ghost" size="sm" onClick={() => { setSearch(""); setDepartmentFilter(""); setStatusFilter(""); setPage(1); }}>
              Reset filter
            </Button>
          </div>
        )}
      </SectionCard>

      <SectionCard>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E3E8EF] px-4 py-3.5 sm:px-5">
          <div>
            <h2 className="text-sm font-semibold text-[#17243A]">Direktori personel</h2>
            <p className="mt-0.5 text-xs text-[#8995A6]">Detail dan tindakan mengikuti hak akses akun.</p>
          </div>
          <span className="text-xs tabular-nums text-[#617086]">{loading ? "Memuat…" : recordsUnavailable ? "Data tidak tersedia" : `${filteredPersonnel.length.toLocaleString("id-ID")} catatan`}</span>
        </div>

        {loading ? (
          <div className="px-6 py-16 text-center text-sm text-[#617086]">Memuat data personel…</div>
        ) : recordsUnavailable ? (
          <div className="p-4 sm:p-6">
            <EmptyState title="Data personel belum dapat dimuat" description="Periksa koneksi dan izin akses akun, lalu muat ulang halaman." />
          </div>
        ) : filteredPersonnel.length === 0 ? (
          <div className="p-4 sm:p-6">
            <EmptyState
              title={personnel.length === 0 ? "Belum ada catatan personel" : "Personel tidak ditemukan"}
              description={personnel.length === 0 ? "Tambahkan catatan personel untuk mulai membangun direktori." : "Ubah kata kunci atau filter untuk melihat hasil lainnya."}
              action={personnel.length === 0 ? <Button size="sm" onClick={openCreateForm}>＋ Tambah personel</Button> : undefined}
            />
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="bg-[#F8FAFC] text-[10px] font-semibold uppercase tracking-[.12em] text-[#617086]">
                  <tr>
                    <th className="px-5 py-3">Personel</th>
                    <th className="px-4 py-3">Jabatan</th>
                    <th className="px-4 py-3">Unit kerja</th>
                    <th className="px-4 py-3">Kontak</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E8EF]">
                  {pageRecords.map((record) => (
                    <tr key={record.id} className="align-middle transition-colors hover:bg-[#F8FAFC]">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-[#17243A]">{record.full_name}</p>
                        <p className="mt-0.5 text-[11px] text-[#8995A6]">{record.id}</p>
                      </td>
                      <td className="px-4 py-3.5 text-[#475569]">{displayValue(record.position)}</td>
                      <td className="px-4 py-3.5 text-[#475569]">{record.department_name ?? "—"}</td>
                      <td className="px-4 py-3.5">
                        <p className="text-[#475569]">{displayValue(record.email)}</p>
                        {record.phone && <p className="mt-0.5 text-[11px] text-[#8995A6]">{record.phone}</p>}
                      </td>
                      <td className="px-4 py-3.5"><StatusBadge status={record.status?.trim() || "Belum ditentukan"} /></td>
                      <td className="px-5 py-3.5">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="sm" onClick={() => setViewing(record)}>Detail</Button>
                          <Button variant="ghost" size="sm" onClick={() => openEditForm(record)}>Edit</Button>
                          <Button variant="danger" size="sm" onClick={() => void deletePersonnel(record)}>Hapus</Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid gap-3 p-3 md:hidden">
              {pageRecords.map((record) => (
                <article key={record.id} className="rounded-xl border border-[#E3E8EF] bg-white p-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="break-words text-sm font-semibold text-[#17243A]">{record.full_name}</p>
                      <p className="mt-0.5 text-[11px] text-[#8995A6]">{displayValue(record.position)}</p>
                    </div>
                    <StatusBadge status={record.status?.trim() || "Belum ditentukan"} />
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-[#E3E8EF] pt-3 text-xs">
                    <div><dt className="text-[#8995A6]">Unit kerja</dt><dd className="mt-1 font-medium text-[#475569]">{record.department_name ?? "—"}</dd></div>
                    <div><dt className="text-[#8995A6]">Kontak</dt><dd className="mt-1 break-all font-medium text-[#475569]">{record.email || record.phone || "—"}</dd></div>
                  </dl>
                  <div className="mt-3 flex flex-wrap gap-2 border-t border-[#E3E8EF] pt-3">
                    <Button variant="secondary" size="sm" onClick={() => setViewing(record)}>Detail</Button>
                    <Button variant="secondary" size="sm" onClick={() => openEditForm(record)}>Edit</Button>
                    <Button variant="danger" size="sm" onClick={() => void deletePersonnel(record)}>Hapus</Button>
                  </div>
                </article>
              ))}
            </div>

            <div className="flex flex-col gap-3 border-t border-[#E3E8EF] px-4 py-3.5 text-xs text-[#617086] sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <p>Menampilkan {(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, filteredPersonnel.length)} dari {filteredPersonnel.length.toLocaleString("id-ID")} personel</p>
              <div className="flex items-center gap-2">
                <Button variant="secondary" size="sm" disabled={currentPage === 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>Sebelumnya</Button>
                <span className="min-w-14 text-center tabular-nums">{currentPage} / {pageCount}</span>
                <Button variant="secondary" size="sm" disabled={currentPage === pageCount} onClick={() => setPage((value) => Math.min(pageCount, value + 1))}>Berikutnya</Button>
              </div>
            </div>
          </>
        )}
      </SectionCard>
    </div>
  );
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