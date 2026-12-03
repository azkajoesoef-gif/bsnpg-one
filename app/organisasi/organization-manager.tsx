"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";
import { demoDepartments, demoPersonnelRecords } from "@/lib/prototype-data";
import { InitialOrganizationSetup } from "./initial-organization-setup";
import { OrganizationChart } from "./organization-chart";
import { Button, EmptyState, MetricCard, PageHeader, SectionCard } from "@/components/ui";

type Member = {
  id: string;
  full_name: string;
  position: string | null;
  department_id: string | null;
};

type Department = {
  id: string;
  name: string;
  description: string | null;
  parent_id: string | null;
  head_member_id: string | null;
};

type DepartmentFormValues = {
  name: string;
  description: string;
  parent_id: string;
  head_member_id: string;
};

type OptionalColumn = "description" | "parent_id" | "head_member_id";

const optionalColumnLabels: Record<OptionalColumn, string> = {
  description: "description",
  parent_id: "parent_id",
  head_member_id: "head_member_id",
};

const emptyValues: DepartmentFormValues = {
  name: "",
  description: "",
  parent_id: "",
  head_member_id: "",
};

const pageSize = 10;
const memberFetchSize = 500;

async function fetchAllMembers() {
  const allMembers: Member[] = [];
  let count: number | null = null;

  for (let from = 0; ; from += memberFetchSize) {
    const result = await supabase
      .from("members")
      .select("id, full_name, position, department_id", { count: "exact" })
      .order("full_name")
      .order("id")
      .range(from, from + memberFetchSize - 1);

    if (result.error) return { data: null, count: null, error: result.error };

    const batch = (result.data ?? []) as Member[];
    allMembers.push(...batch);
    count = result.count;
    if (batch.length < memberFetchSize) break;
  }

  return { data: allMembers, count, error: null };
}

function isMissingColumn(error: { code?: string; message: string }) {
  return (
    error.code === "42703" ||
    error.code === "PGRST204" ||
    /column .* does not exist|could not find.*column/i.test(error.message)
  );
}

function getDepth(department: Department, byId: Map<string, Department>) {
  let depth = 0;
  let parentId = department.parent_id;
  const seen = new Set([department.id]);

  while (parentId && byId.has(parentId) && !seen.has(parentId)) {
    seen.add(parentId);
    depth += 1;
    parentId = byId.get(parentId)?.parent_id ?? null;
  }

  return depth;
}

function sortAsTree(departments: Department[]) {
  const includedIds = new Set(departments.map((department) => department.id));
  const childrenByParent = new Map<string | null, Department[]>();

  for (const department of departments) {
    const parentId =
      department.parent_id && includedIds.has(department.parent_id)
        ? department.parent_id
        : null;
    const siblings = childrenByParent.get(parentId) ?? [];
    siblings.push(department);
    childrenByParent.set(parentId, siblings);
  }

  for (const siblings of childrenByParent.values()) {
    siblings.sort((first, second) => first.name.localeCompare(second.name));
  }

  const ordered: Department[] = [];
  const visited = new Set<string>();
  const visit = (department: Department) => {
    if (visited.has(department.id)) return;
    visited.add(department.id);
    ordered.push(department);
    for (const child of childrenByParent.get(department.id) ?? []) visit(child);
  };

  for (const root of childrenByParent.get(null) ?? []) visit(root);
  for (const department of departments) visit(department);

  return ordered;
}

function getDescendants(departmentId: string, departments: Department[]) {
  const descendants = new Set<string>();
  let changed = true;

  while (changed) {
    changed = false;
    for (const department of departments) {
      if (
        department.parent_id &&
        (department.parent_id === departmentId || descendants.has(department.parent_id)) &&
        !descendants.has(department.id)
      ) {
        descendants.add(department.id);
        changed = true;
      }
    }
  }

  return descendants;
}

export function OrganizationManager() {
  const [activeView, setActiveView] = useState<"table" | "chart" | "setup">("table");
  const [departments, setDepartments] = useState<Department[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [departmentTotal, setDepartmentTotal] = useState<number | null>(null);
  const [memberTotal, setMemberTotal] = useState<number | null>(null);
  const [availableColumns, setAvailableColumns] = useState<Set<OptionalColumn>>(
    new Set()
  );
  const [missingColumns, setMissingColumns] = useState<Set<OptionalColumn>>(
    new Set()
  );
  const [loading, setLoading] = useState(true);
  const [demoMode, setDemoMode] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [departmentsUnavailable, setDepartmentsUnavailable] = useState(false);
  const [membersUnavailable, setMembersUnavailable] = useState(false);
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [editing, setEditing] = useState<Department | null>(null);
  const [viewing, setViewing] = useState<Department | null>(null);
  const [assigning, setAssigning] = useState<Department | null>(null);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadOrganization() {
      setLoading(true);
      setLoadError("");
      setDemoMode(false);
      setDepartmentsUnavailable(false);
      setMembersUnavailable(false);
      setAvailableColumns(new Set());
      setMissingColumns(new Set());
      setDepartmentTotal(null);
      setMemberTotal(null);

      try {
        const [departmentResult, memberResult, descriptionResult, parentResult, headResult] =
          await Promise.all([
            supabase
              .from("departments")
              .select("id, name", { count: "exact" })
              .order("name"),
            fetchAllMembers(),
            supabase.from("departments").select("id, description"),
            supabase.from("departments").select("id, parent_id"),
            supabase.from("departments").select("id, head_member_id"),
          ]);

        if (!active) return;

        if (departmentResult.error || memberResult.error) {
          setDepartments([]);
          setMembers([]);
          setDepartmentTotal(null);
          setMemberTotal(null);
          setLoadError(
            departmentResult.error
              ? `Failed to load departments: ${departmentResult.error.message}`
              : `Failed to load members: ${memberResult.error?.message ?? "Unknown error"}`
          );
          return;
        }

        const errors: string[] = [];
        setDepartmentTotal(departmentResult.count ?? departmentResult.data?.length ?? 0);
        setMemberTotal(memberResult.count ?? memberResult.data?.length ?? 0);

        const columnResults: [
          OptionalColumn,
          { data: unknown[] | null; error: { code?: string; message: string } | null },
        ][] = [
          ["description", descriptionResult],
          ["parent_id", parentResult],
          ["head_member_id", headResult],
        ];
        const supported = new Set<OptionalColumn>();
        const missing = new Set<OptionalColumn>();
        const optionalRows = new Map<OptionalColumn, Map<string, string | null>>();

        for (const [column, result] of columnResults) {
          if (!result.error) {
            supported.add(column);
            optionalRows.set(
              column,
              new Map(
                (result.data ?? []).map((row) => {
                  const record = row as Record<string, unknown>;
                  return [
                    String(record.id),
                    typeof record[column] === "string" ? record[column] : null,
                  ];
                })
              )
            );
          } else if (isMissingColumn(result.error)) {
            missing.add(column);
          } else {
            errors.push(`${column}: ${result.error.message}`);
          }
        }

        setAvailableColumns(supported);
        setMissingColumns(missing);
        setLoadError(errors.join(" "));

        const baseDepartments = (departmentResult.data ?? []) as {
          id: string;
          name: string;
        }[];
        setDepartments(
          baseDepartments.map((department) => ({
            ...department,
            description:
              optionalRows.get("description")?.get(department.id) ?? null,
            parent_id: optionalRows.get("parent_id")?.get(department.id) ?? null,
            head_member_id:
              optionalRows.get("head_member_id")?.get(department.id) ?? null,
          }))
        );
        setMembers(memberResult.data ?? []);
      } catch (error) {
        if (!active) return;
        setDepartments([]);
        setMembers([]);
        setDepartmentTotal(null);
        setMemberTotal(null);
        setLoadError(
          error instanceof Error ? error.message : "Unexpected error loading organization."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadOrganization();
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const departmentById = useMemo(
    () => new Map(departments.map((department) => [department.id, department])),
    [departments]
  );
  const memberById = useMemo(
    () => new Map(members.map((member) => [member.id, member])),
    [members]
  );
  const memberCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const member of members) {
      if (member.department_id) {
        counts.set(member.department_id, (counts.get(member.department_id) ?? 0) + 1);
      }
    }
    return counts;
  }, [members]);

  const normalizedSearch = search.trim().toLocaleLowerCase();
  const matchingDepartments = departments.filter((department) => {
      const parentName = department.parent_id
        ? departmentById.get(department.parent_id)?.name
        : "";
      const headName = department.head_member_id
        ? memberById.get(department.head_member_id)?.full_name
        : "";
      const assignedNames = members
        .filter((member) => member.department_id === department.id)
        .map((member) => member.full_name)
        .join(" ");

      return (
        !normalizedSearch ||
        [department.name, department.description, parentName, headName, assignedNames].some(
          (value) => value?.toLocaleLowerCase().includes(normalizedSearch)
        )
      );
    });
  const filteredDepartments = sortAsTree(matchingDepartments);

  const pageCount = Math.max(1, Math.ceil(filteredDepartments.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageDepartments = filteredDepartments.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );
  const unsupportedOptional = Array.from(missingColumns);

  function openCreateForm() {
    setNotice("");
    setEditing(null);
    setShowForm(true);
  }

  function openEditForm(department: Department) {
    setNotice("");
    setEditing(department);
    setViewing(null);
    setShowForm(true);
  }

  async function saveDepartment(values: DepartmentFormValues): Promise<string | null> {
    if (demoMode) {
      const demoDepartment: Department = {
        id: editing?.id ?? `demo-department-${crypto.randomUUID()}`,
        name: values.name.trim(),
        description: values.description.trim() || null,
        parent_id: values.parent_id || null,
        head_member_id: values.head_member_id || null,
      };
      setDepartments((current) =>
        editing
          ? current.map((item) => item.id === editing.id ? demoDepartment : item)
          : [...current, demoDepartment]
      );
      setDepartmentTotal((current) => editing ? current : (current ?? 0) + 1);
      setNotice("Demo organization unit saved locally for this browser session.");
      setShowForm(false);
      return null;
    }

    const payload: Record<string, string | null> = { name: values.name.trim() };
    if (availableColumns.has("description")) {
      payload.description = values.description.trim() || null;
    }
    if (availableColumns.has("parent_id")) {
      payload.parent_id = values.parent_id || null;
    }
    if (availableColumns.has("head_member_id")) {
      payload.head_member_id = values.head_member_id || null;
    }

    const query = editing
      ? supabase.from("departments").update(payload).eq("id", editing.id)
      : supabase.from("departments").insert(payload);
    const { data, error } = await query.select("id, name").maybeSingle();

    if (error) return error.message;
    if (!data) return "No unit was changed. Check your access and try again.";

    setNotice(editing ? "Organization unit updated." : "Organization unit created.");
    setShowForm(false);
    setReloadKey((key) => key + 1);
    return null;
  }

  async function deleteDepartment(department: Department) {
    const confirmed = window.confirm(
      `Delete ${department.name}? Personnel assignments or child units may prevent deletion.`
    );
    if (!confirmed) return;

    setNotice("");
    if (demoMode) {
      const hasChildren = departments.some((item) => item.parent_id === department.id);
      const hasMembers = members.some((member) => member.department_id === department.id);
      if (hasChildren || hasMembers) {
        setLoadError("Demo unit has assigned personnel or child units; reassign them before deleting.");
        return;
      }
      setDepartments((current) => current.filter((item) => item.id !== department.id));
      setDepartmentTotal((current) => Math.max(0, (current ?? departments.length) - 1));
      setNotice("Demo organization unit removed from this browser session.");
      setViewing(null);
      return;
    }

    try {
      const { data, error } = await supabase
        .from("departments")
        .delete()
        .eq("id", department.id)
        .select("id")
        .maybeSingle();

      if (error) {
        setLoadError(`Organization unit could not be deleted: ${error.message}`);
        return;
      }
      if (!data) {
        setLoadError("No unit was deleted. Check your access and try again.");
        return;
      }

      setLoadError("");
      setNotice("Organization unit deleted.");
      setViewing(null);
      setReloadKey((key) => key + 1);
    } catch (error) {
      setLoadError(
        `Organization unit could not be deleted: ${
          error instanceof Error ? error.message : "Unexpected request error"
        }`
      );
    }
  }

  async function saveAssignments(
    department: Department,
    selectedMemberIds: string[]
  ): Promise<string | null> {
    if (demoMode) {
      const selected = new Set(selectedMemberIds);
      setMembers((current) => current.map((member) => ({
        ...member,
        department_id: selected.has(member.id) ? department.id : member.department_id === department.id ? null : member.department_id,
      })));
      setNotice("Demo personnel assignments updated locally for this browser session.");
      setAssigning(null);
      return null;
    }

    const selected = new Set(selectedMemberIds);
    const toAssign = members
      .filter((member) => selected.has(member.id) && member.department_id !== department.id)
      .map((member) => member.id);
    const toRelease = members
      .filter((member) => member.department_id === department.id && !selected.has(member.id))
      .map((member) => member.id);

    const operations = await Promise.all(
      [
        toAssign.length > 0
          ? supabase
              .from("members")
              .update({ department_id: department.id })
              .in("id", toAssign)
              .select("id")
          : Promise.resolve({ data: [], error: null }),
        toRelease.length > 0
          ? supabase
              .from("members")
              .update({ department_id: null })
              .in("id", toRelease)
              .select("id")
          : Promise.resolve({ data: [], error: null }),
      ] as const
    );

    for (const [index, result] of operations.entries()) {
      if (result.error) {
        return `Personnel assignment could not be saved: ${result.error.message}`;
      }

      const expectedCount = index === 0 ? toAssign.length : toRelease.length;
      if (result.data.length !== expectedCount) {
        return "Some personnel were not updated. Check access to those member records and retry.";
      }
    }

    setNotice("Personnel assignments updated.");
    setLoadError("");
    setAssigning(null);
    setReloadKey((key) => key + 1);
    return null;
  }

  const unitsUnavailable = !loading && departmentsUnavailable;
  const metricValue = (value: number, unavailable = false) =>
    loading ? "…" : unavailable ? "—" : value.toLocaleString("id-ID");
  const unitsWithMembers = departments.filter((department) => (memberCounts.get(department.id) ?? 0) > 0).length;
  const childUnitCount = departments.filter((department) => Boolean(department.parent_id)).length;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="MANAJEMEN · TATA KELOLA"
        title="Organisasi"
        description="Kelola unit kerja, hubungan hierarki, pimpinan unit, dan penempatan personel."
        actions={activeView === "table" ? <Button onClick={openCreateForm}>＋ Tambah unit</Button> : undefined}
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <MetricCard label="Unit organisasi" value={metricValue(departmentTotal ?? departments.length, departmentsUnavailable)} detail="Unit yang dapat diakses" tone="navy" />
        <MetricCard label="Total personel" value={metricValue(memberTotal ?? members.length, membersUnavailable)} detail="Data anggota yang dapat diakses" tone="blue" />
        <MetricCard label="Unit beranggota" value={metricValue(unitsWithMembers, membersUnavailable)} detail="Memiliki penempatan personel" tone="green" />
        <MetricCard label="Unit turunan" value={metricValue(childUnitCount, !availableColumns.has("parent_id"))} detail={availableColumns.has("parent_id") ? "Memiliki unit induk" : "Kolom hierarki belum tersedia"} tone="gold" />
      </div>

      <SectionCard className="p-1.5">
        <div className="flex min-w-0 gap-1 overflow-x-auto" role="tablist" aria-label="Tampilan organisasi">
          {([
            ["table", "Daftar unit"],
            ["chart", "Bagan organisasi"],
            ["setup", "Inisialisasi struktur"],
          ] as const).map(([view, label]) => (
            <button
              key={view}
              type="button"
              role="tab"
              aria-selected={activeView === view}
              onClick={() => setActiveView(view)}
              className={[
                "shrink-0 rounded-[10px] px-3.5 py-2.5 text-xs font-semibold transition-colors sm:text-sm",
                activeView === view ? "bg-[#10213D] text-white shadow-sm" : "text-[#617086] hover:bg-[#F1F5F9] hover:text-[#17243A]",
              ].join(" ")}
            >
              {label}
            </button>
          ))}
        </div>
      </SectionCard>

      {demoMode && (
        <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <strong>MODE UJI ·</strong> Unit dan personel contoh ditampilkan. Perubahan hanya tersimpan pada sesi browser ini, bukan Supabase.
        </div>
      )}
      {notice && (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div>
      )}
      {loadError && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{loadError}</div>
      )}
      {unsupportedOptional.length > 0 && !loading && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Sebagian kolom opsional belum tersedia pada skema saat ini: {unsupportedOptional.map((column) => optionalColumnLabels[column]).join(", ")}.
        </div>
      )}

      {activeView === "table" && (
        <div className="space-y-4">
          <SectionCard className="p-3 sm:p-4">
            <label className="block">
              <span className="sr-only">Cari unit organisasi</span>
              <input
                type="search"
                value={search}
                onChange={(event) => { setSearch(event.target.value); setPage(1); }}
                placeholder="Cari nama unit, deskripsi, pimpinan, atau personel…"
                className="w-full rounded-[10px] border border-[#E3E8EF] bg-white px-3.5 py-2.5 text-sm text-[#17243A] outline-none transition placeholder:text-[#8995A6] focus:border-[#B8912B] focus:ring-2 focus:ring-[#FBF7E9]"
              />
            </label>
            {search && (
              <div className="mt-3 flex items-center justify-between border-t border-[#E3E8EF] pt-3">
                <span className="text-xs text-[#617086]">{filteredDepartments.length.toLocaleString("id-ID")} unit ditemukan</span>
                <Button variant="ghost" size="sm" onClick={() => { setSearch(""); setPage(1); }}>Reset pencarian</Button>
              </div>
            )}
          </SectionCard>

          <SectionCard>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E3E8EF] px-4 py-3.5 sm:px-5">
              <div>
                <h2 className="text-sm font-semibold text-[#17243A]">Daftar unit organisasi</h2>
                <p className="mt-0.5 text-xs text-[#8995A6]">Hierarki dan penempatan ditampilkan berdasarkan data yang tersedia.</p>
              </div>
              <span className="text-xs tabular-nums text-[#617086]">{loading ? "Memuat…" : unitsUnavailable ? "Data tidak tersedia" : `${filteredDepartments.length.toLocaleString("id-ID")} unit`}</span>
            </div>

            {loading ? (
              <div className="px-6 py-16 text-center text-sm text-[#617086]">Memuat struktur organisasi…</div>
            ) : unitsUnavailable ? (
              <div className="p-4 sm:p-6"><EmptyState title="Data organisasi belum dapat dimuat" description="Periksa koneksi dan izin akses akun, lalu muat ulang halaman." /></div>
            ) : departments.length === 0 ? (
              <div className="p-4 sm:p-6">
                <EmptyState title="Belum ada unit organisasi" description="Buat unit pertama untuk mulai menyusun struktur organisasi." action={<Button size="sm" onClick={openCreateForm}>＋ Tambah unit</Button>} />
              </div>
            ) : filteredDepartments.length === 0 ? (
              <div className="p-4 sm:p-6"><EmptyState title="Unit tidak ditemukan" description="Ubah kata kunci pencarian untuk melihat unit lainnya." /></div>
            ) : (
              <>
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full min-w-[900px] text-left text-sm">
                    <thead className="bg-[#F8FAFC] text-[10px] font-semibold uppercase tracking-[.12em] text-[#617086]">
                      <tr>
                        <th className="px-5 py-3">Unit organisasi</th>
                        <th className="px-4 py-3">Unit induk</th>
                        <th className="px-4 py-3">Pimpinan unit</th>
                        <th className="px-4 py-3">Personel</th>
                        <th className="px-5 py-3 text-right">Tindakan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E3E8EF]">
                      {pageDepartments.map((department) => {
                        const depth = getDepth(department, departmentById);
                        const assigned = members.filter((member) => member.department_id === department.id);
                        const head = department.head_member_id ? memberById.get(department.head_member_id) : undefined;
                        const parent = department.parent_id ? departmentById.get(department.parent_id) : undefined;
                        return (
                          <tr key={department.id} className="align-top transition-colors hover:bg-[#F8FAFC]">
                            <td className="px-5 py-3.5">
                              <div className="flex items-start gap-2" style={{ paddingLeft: `${Math.min(depth, 5) * 16}px` }}>
                                {depth > 0 && <span className="mt-0.5 text-[#B8912B]" aria-hidden="true">↳</span>}
                                <div className="min-w-0">
                                  <p className="font-semibold text-[#17243A]">{department.name}</p>
                                  {department.description && <p className="mt-0.5 max-w-sm truncate text-xs text-[#8995A6]">{department.description}</p>}
                                  {depth === 0 && department.parent_id && !parent && <p className="mt-1 text-[11px] text-amber-700">Unit induk tidak terlihat pada daftar ini</p>}
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-[#475569]">{parent?.name ?? "—"}</td>
                            <td className="px-4 py-3.5 text-[#475569]">{head?.full_name ?? "—"}</td>
                            <td className="px-4 py-3.5">
                              {membersUnavailable ? <span className="text-[#8995A6]">—</span> : (
                                <>
                                  <span className="font-semibold tabular-nums text-[#17243A]">{memberCounts.get(department.id) ?? 0}</span>
                                  {assigned.length > 0 && <p className="mt-0.5 max-w-[180px] truncate text-[11px] text-[#8995A6]">{assigned.slice(0, 3).map((member) => member.full_name).join(", ")}{assigned.length > 3 ? ` +${assigned.length - 3}` : ""}</p>}
                                </>
                              )}
                            </td>
                            <td className="px-5 py-3.5">
                              <div className="flex justify-end gap-1">
                                <Button size="sm" variant="ghost" onClick={() => setViewing(department)}>Detail</Button>
                                <Button size="sm" variant="ghost" onClick={() => openEditForm(department)}>Edit</Button>
                                <Button size="sm" variant="danger" onClick={() => void deleteDepartment(department)}>Hapus</Button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="grid gap-3 p-3 md:hidden">
                  {pageDepartments.map((department) => {
                    const depth = getDepth(department, departmentById);
                    const assigned = members.filter((member) => member.department_id === department.id);
                    const head = department.head_member_id ? memberById.get(department.head_member_id) : undefined;
                    const parent = department.parent_id ? departmentById.get(department.parent_id) : undefined;
                    return (
                      <article key={department.id} className="rounded-xl border border-[#E3E8EF] bg-white p-3.5">
                        <div className="flex items-start gap-2">
                          {depth > 0 && <span className="mt-0.5 text-[#B8912B]" aria-hidden="true">↳</span>}
                          <p className="break-words text-sm font-semibold text-[#17243A]">{department.name}</p>
                        </div>
                        <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-[#E3E8EF] pt-3 text-xs">
                          <div><dt className="text-[#8995A6]">Unit induk</dt><dd className="mt-1 font-medium text-[#475569]">{parent?.name ?? "—"}</dd></div>
                          <div><dt className="text-[#8995A6]">Pimpinan</dt><dd className="mt-1 font-medium text-[#475569]">{head?.full_name ?? "—"}</dd></div>
                          <div><dt className="text-[#8995A6]">Personel</dt><dd className="mt-1 font-medium text-[#475569]">{membersUnavailable ? "—" : memberCounts.get(department.id) ?? 0}</dd></div>
                          <div><dt className="text-[#8995A6]">Bagian</dt><dd className="mt-1 font-medium text-[#475569]">{department.description || "—"}</dd></div>
                        </dl>
                        <div className="mt-3 flex flex-wrap gap-2 border-t border-[#E3E8EF] pt-3">
                          <Button size="sm" variant="secondary" onClick={() => setViewing(department)}>Detail</Button>
                          <Button size="sm" variant="secondary" onClick={() => openEditForm(department)}>Edit</Button>
                          <Button size="sm" variant="danger" onClick={() => void deleteDepartment(department)}>Hapus</Button>
                        </div>
                      </article>
                    );
                  })}
                </div>

                <div className="flex flex-col gap-3 border-t border-[#E3E8EF] px-4 py-3.5 text-xs text-[#617086] sm:flex-row sm:items-center sm:justify-between sm:px-5">
                  <p>Menampilkan {(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, filteredDepartments.length)} dari {filteredDepartments.length.toLocaleString("id-ID")} unit</p>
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
      )}

      {activeView === "chart" && (
        <OrganizationChart
          departments={departments}
          members={members}
          parentColumnAvailable={availableColumns.has("parent_id")}
          parentColumnMissing={missingColumns.has("parent_id")}
          headColumnAvailable={availableColumns.has("head_member_id")}
          headColumnMissing={missingColumns.has("head_member_id")}
          membersUnavailable={membersUnavailable}
          loading={loading}
        />
      )}

      {activeView === "setup" && (
        <InitialOrganizationSetup
          departments={departments}
          parentColumnAvailable={availableColumns.has("parent_id")}
          parentColumnMissing={missingColumns.has("parent_id")}
          demoMode={demoMode}
          onInitialized={(demoUnits) => {
            if (demoMode && demoUnits) {
              setDepartments(demoUnits.map((unit) => ({ ...unit, description: null, head_member_id: null })));
              setDepartmentTotal(demoUnits.length);
            } else {
              setReloadKey((key) => key + 1);
            }
          }}
        />
      )}
    </div>
  );
      {showForm && (
        <DepartmentForm
          key={editing?.id ?? "new"}
          department={editing}
          departments={departments}
          members={members}
          availableColumns={availableColumns}
          onClose={() => setShowForm(false)}
          onSave={saveDepartment}
        />
      )}
      {viewing && (
        <DepartmentDetails
          department={viewing}
          parentName={viewing.parent_id ? departmentById.get(viewing.parent_id)?.name : null}
          headName={
            viewing.head_member_id
              ? memberById.get(viewing.head_member_id)?.full_name
              : null
          }
          members={members.filter((member) => member.department_id === viewing.id)}
          membersUnavailable={membersUnavailable}
          onClose={() => setViewing(null)}
          onEdit={() => openEditForm(viewing)}
          onAssign={() => {
            setAssigning(viewing);
            setViewing(null);
          }}
          onDelete={() => void deleteDepartment(viewing)}
        />
      )}
      {assigning && (
        <PersonnelAssignmentForm
          department={assigning}
          departments={departments}
          members={members}
          onClose={() => setAssigning(null)}
          onSave={(memberIds) => saveAssignments(assigning, memberIds)}
        />
      )}
    </div>
  );
}

function DepartmentForm({
  department,
  departments,
  members,
  availableColumns,
  onClose,
  onSave,
}: {
  department: Department | null;
  departments: Department[];
  members: Member[];
  availableColumns: Set<OptionalColumn>;
  onClose: () => void;
  onSave: (values: DepartmentFormValues) => Promise<string | null>;
}) {
  const [values, setValues] = useState<DepartmentFormValues>(() =>
    department
      ? {
          name: department.name,
          description: department.description ?? "",
          parent_id: department.parent_id ?? "",
          head_member_id: department.head_member_id ?? "",
        }
      : emptyValues
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const descendants = department
    ? getDescendants(department.id, departments)
    : new Set<string>();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (department && values.parent_id === department.id) {
      setError("A unit cannot be its own parent.");
      return;
    }
    if (values.parent_id && descendants.has(values.parent_id)) {
      setError("A unit cannot be moved below one of its own child units.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const saveError = await onSave(values);
      if (saveError) setError(saveError);
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : "Unable to save organization unit."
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
        aria-labelledby="organization-form-title"
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-xl"
      >
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-5">
          <div>
            <h2 id="organization-form-title" className="text-lg font-bold text-[#101c35]">
              {department ? "Edit organization unit" : "Add organization unit"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Enter unit details and optional reporting relationships.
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
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-700">
              Unit name <span className="text-red-700">*</span>
            </span>
            <input
              required
              maxLength={200}
              value={values.name}
              onChange={(event) => setValues((current) => ({ ...current, name: event.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#a67c00]"
            />
          </label>

          {availableColumns.has("description") && (
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-700">Description</span>
              <textarea
                rows={3}
                maxLength={2000}
                value={values.description}
                onChange={(event) =>
                  setValues((current) => ({ ...current, description: event.target.value }))
                }
                className="w-full resize-y rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#a67c00]"
              />
            </label>
          )}

          {availableColumns.has("parent_id") && (
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-700">Parent unit</span>
              <select
                value={values.parent_id}
                onChange={(event) =>
                  setValues((current) => ({ ...current, parent_id: event.target.value }))
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#a67c00]"
              >
                <option value="">No parent unit</option>
                {departments
                  .filter(
                    (item) =>
                      item.id !== department?.id && !descendants.has(item.id)
                  )
                  .map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
              </select>
            </label>
          )}

          {availableColumns.has("head_member_id") && (
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-700">Unit head</span>
              <select
                value={values.head_member_id}
                onChange={(event) =>
                  setValues((current) => ({ ...current, head_member_id: event.target.value }))
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#a67c00]"
              >
                <option value="">No unit head</option>
                {members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.full_name}
                    {member.position ? ` · ${member.position}` : ""}
                  </option>
                ))}
              </select>
            </label>
          )}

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
              {saving ? "Saving…" : department ? "Save changes" : "Create unit"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

function DepartmentDetails({
  department,
  parentName,
  headName,
  members,
  membersUnavailable,
  onClose,
  onEdit,
  onAssign,
  onDelete,
}: {
  department: Department;
  parentName: string | null | undefined;
  headName: string | null | undefined;
  members: Member[];
  membersUnavailable: boolean;
  onClose: () => void;
  onEdit: () => void;
  onAssign: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="organization-detail-title"
        className="w-full max-w-xl rounded-xl bg-white shadow-xl"
      >
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#8a6800]">
              Organization unit
            </p>
            <h2 id="organization-detail-title" className="mt-1 text-lg font-bold text-[#101c35]">
              {department.name}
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
          {[
            ["Description", department.description],
            ["Parent unit", parentName],
            ["Unit head", headName],
            [
              "Personnel assigned",
              membersUnavailable ? "Unavailable" : String(members.length),
            ],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs text-slate-500">{label}</dt>
              <dd className="mt-1 break-words text-sm font-medium text-slate-800">
                {value || "—"}
              </dd>
            </div>
          ))}
          <div className="sm:col-span-2">
            <dt className="text-xs text-slate-500">Assigned personnel</dt>
            <dd className="mt-1 text-sm font-medium text-slate-800">
              {membersUnavailable
                ? "Unable to load assignments."
                : members.length
                  ? members.map((member) => member.full_name).join(", ")
                  : "None"}
            </dd>
          </div>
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
            onClick={onAssign}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Assign personnel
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

function PersonnelAssignmentForm({
  department,
  departments,
  members,
  onClose,
  onSave,
}: {
  department: Department;
  departments: Department[];
  members: Member[];
  onClose: () => void;
  onSave: (memberIds: string[]) => Promise<string | null>;
}) {
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    members
      .filter((member) => member.department_id === department.id)
      .map((member) => member.id)
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const departmentById = new Map(
    departments.map((item) => [item.id, item.name])
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const saveError = await onSave(selectedIds);
      if (saveError) setError(saveError);
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to save personnel assignments."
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
        aria-labelledby="assignment-title"
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-xl"
      >
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-5">
          <div>
            <h2 id="assignment-title" className="text-lg font-bold text-[#101c35]">
              Assign personnel
            </h2>
            <p className="mt-1 text-sm text-slate-500">{department.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close assignment form"
            className="rounded-lg px-2 py-1 text-xl text-slate-500 hover:bg-slate-100"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5">
          {members.length === 0 ? (
            <p className="rounded-lg bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
              No personnel records are available to assign.
            </p>
          ) : (
            <div className="max-h-[50vh] divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">
              {members.map((member) => {
                const currentDepartment = member.department_id
                  ? departmentById.get(member.department_id)
                  : null;
                const checked = selectedIds.includes(member.id);

                return (
                  <label
                    key={member.id}
                    className="flex cursor-pointer items-start gap-3 px-4 py-3 hover:bg-slate-50"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(event) => {
                        setSelectedIds((current) =>
                          event.target.checked
                            ? [...current, member.id]
                            : current.filter((id) => id !== member.id)
                        );
                      }}
                      className="mt-1 h-4 w-4 accent-[#101c35]"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium text-slate-800">
                        {member.full_name}
                      </span>
                      <span className="mt-0.5 block text-xs text-slate-500">
                        {member.position || "No position"}
                        {member.department_id !== department.id && currentDepartment
                          ? ` · Currently assigned to ${currentDepartment}`
                          : member.department_id && !currentDepartment
                            ? " · Assigned to a unit not visible to you"
                            : ""}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          )}

          <p className="mt-3 text-xs leading-5 text-slate-500">
            Selecting a person currently assigned elsewhere moves them to this unit. Clearing a
            selected person removes their department assignment.
          </p>

          {error && (
            <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
              {error}
            </p>
          )}

          <div className="mt-5 flex justify-end gap-3 border-t border-slate-100 pt-5">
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
              {saving ? "Saving…" : "Save assignments"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}