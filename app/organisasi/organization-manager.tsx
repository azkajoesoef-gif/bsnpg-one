"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { signOut } from "@/app/actions/auth";
import { supabase } from "@/lib/supabase";
import { demoDepartments, demoPersonnelRecords } from "@/lib/prototype-data";
import { InitialOrganizationSetup } from "./initial-organization-setup";
import { OrganizationChart } from "./organization-chart";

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

export function OrganizationManager({ email }: { email: string }) {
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
          setDemoMode(true);
          setDepartments(demoDepartments);
          setMembers(demoPersonnelRecords.map((record) => ({
            id: record.id,
            full_name: record.full_name,
            position: record.position,
            department_id: record.department_id,
          })));
          setDepartmentTotal(demoDepartments.length);
          setMemberTotal(demoPersonnelRecords.length);
          setAvailableColumns(new Set(["description", "parent_id", "head_member_id"]));
          setMissingColumns(new Set());
          setDepartmentsUnavailable(false);
          setMembersUnavailable(false);
          setLoadError("");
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
      } catch {
        if (!active) return;
        setDemoMode(true);
        setDepartments(demoDepartments);
        setMembers(demoPersonnelRecords.map((record) => ({
          id: record.id,
          full_name: record.full_name,
          position: record.position,
          department_id: record.department_id,
        })));
        setDepartmentTotal(demoDepartments.length);
        setMemberTotal(demoPersonnelRecords.length);
        setAvailableColumns(new Set(["description", "parent_id", "head_member_id"]));
        setMissingColumns(new Set());
        setDepartmentsUnavailable(false);
        setMembersUnavailable(false);
        setLoadError("");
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

  return (
    <div className="flex min-h-screen bg-[#f4f6fa] text-slate-800">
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
            { name: "Dashboard", icon: "◫", href: "/" },
            { name: "Personel", icon: "♙", href: "/personel" },
            { name: "Organisasi", icon: "♧", href: "/organisasi" },
            { name: "BSNPG Academy", icon: "▣", href: "/academy" },
            { name: "Kegiatan", icon: "◷", href: "/kegiatan" },
            { name: "Laporan", icon: "▤", href: "/laporan" },
            { name: "Dokumen", icon: "▱", href: "/dokumen" },
          ].map((item) => {
            const className = `flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${
              item.name === "Organisasi"
                ? "bg-[#f4c542] font-semibold text-[#101c35]"
                : "text-slate-300 hover:bg-white/5"
            }`;

            return item.href ? (
              <Link key={item.name} href={item.href} className={className}>
                <span className="w-6 text-lg">{item.icon}</span>
                {item.name}
              </Link>
            ) : (
              <span key={item.name} className={`${className} opacity-70`}>
                <span className="w-6 text-lg">{item.icon}</span>
                {item.name}
              </span>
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
            <h2 className="text-xl font-bold">Organisasi</h2>
          </div>
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="hidden items-center gap-3 sm:flex">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#101c35] font-bold text-white">
                {email ? email[0].toUpperCase() : "U"}
              </div>
              <p className="hidden max-w-48 truncate text-sm text-slate-600 lg:block">
                {email}
              </p>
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
              <h1 className="text-3xl font-bold tracking-tight">Organization Management</h1>
              <p className="mt-2 text-sm text-slate-500">
                Manage organization units and personnel assignments.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
                <p className="text-xs text-slate-500">Organization units</p>
                <p className="text-xl font-bold text-[#101c35]">
                  {loading
                    ? "…"
                    : departmentsUnavailable
                      ? "—"
                      : (departmentTotal ?? departments.length).toLocaleString("id-ID")}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
                <p className="text-xs text-slate-500">Personnel</p>
                <p className="text-xl font-bold text-[#101c35]">
                  {loading
                    ? "…"
                    : membersUnavailable
                      ? "—"
                      : (memberTotal ?? members.length).toLocaleString("id-ID")}
                </p>
              </div>
              {activeView === "table" && (
                <button
                  type="button"
                  onClick={openCreateForm}
                  className="rounded-xl bg-[#101c35] px-4 py-3 text-sm font-medium text-white transition hover:bg-[#1b2d50]"
                >
                  + Add Unit
                </button>
              )}
            </div>
          </div>

          <div className="mb-5 overflow-x-auto border-b border-slate-200">
            <div className="flex min-w-max gap-1" role="tablist" aria-label="Organization views">
              {[
                ["table", "Table View"],
                ["chart", "Organization Chart"],
                ["setup", "Initial Organization Setup"],
              ].map(([view, label]) => (
                <button
                  key={view}
                  type="button"
                  role="tab"
                  aria-selected={activeView === view}
                  onClick={() => setActiveView(view as "table" | "chart" | "setup")}
                  className={`border-b-2 px-4 py-3 text-sm font-medium transition ${
                    activeView === view
                      ? "border-[#f4c542] text-[#101c35]"
                      : "border-transparent text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {demoMode && (
            <div role="status" className="mb-5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
              <span className="font-semibold">MODE DEMO.</span> Unit/personel contoh ditampilkan karena database belum dapat dibaca. Perubahan hanya tersimpan di sesi browser ini, bukan Supabase.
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
          {unsupportedOptional.length > 0 && !loading && (
            <div className="mb-5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              Optional organization fields unavailable in the current schema: {unsupportedOptional
                .map((column) => optionalColumnLabels[column])
                .join(", ")}.
            </div>
          )}

          {activeView === "table" && (
            <>
              <div className="mb-5 border-y border-slate-200 bg-white px-4 py-4 md:px-5">
                <label className="block max-w-xl">
                  <span className="sr-only">Search organization units</span>
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => {
                      setSearch(event.target.value);
                      setPage(1);
                    }}
                    placeholder="Search units, descriptions, heads or assigned personnel"
                    className="w-full rounded-lg border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-[#a67c00] focus:ring-2 focus:ring-[#f4c542]/25"
                  />
                </label>
              </div>

              <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            {loading ? (
              <div className="px-6 py-16 text-center text-sm text-slate-500">
                Loading organization data…
              </div>
            ) : departmentsUnavailable ? (
              <div className="px-6 py-16 text-center text-sm text-slate-600">
                Organization units are unavailable. Resolve the access issue and reload the page.
              </div>
            ) : departments.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <h2 className="font-semibold text-slate-800">No organization units yet</h2>
                <p className="mt-2 text-sm text-slate-500">
                  Create the first unit to begin building the organizational structure.
                </p>
                <button
                  type="button"
                  onClick={openCreateForm}
                  className="mt-5 rounded-lg bg-[#101c35] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1b2d50]"
                >
                  + Add Unit
                </button>
              </div>
            ) : filteredDepartments.length === 0 ? (
              <div className="px-6 py-16 text-center text-sm text-slate-500">
                No organization units match this search.
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[980px] text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="px-5 py-3 font-semibold">Organization unit</th>
                        <th className="px-5 py-3 font-semibold">Description</th>
                        <th className="px-5 py-3 font-semibold">Parent unit</th>
                        <th className="px-5 py-3 font-semibold">Unit head</th>
                        <th className="px-5 py-3 font-semibold">Assigned personnel</th>
                        <th className="px-5 py-3 font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {pageDepartments.map((department) => {
                        const depth = getDepth(department, departmentById);
                        const assigned = members.filter(
                          (member) => member.department_id === department.id
                        );
                        const head = department.head_member_id
                          ? memberById.get(department.head_member_id)
                          : undefined;
                        const parent = department.parent_id
                          ? departmentById.get(department.parent_id)
                          : undefined;

                        return (
                          <tr key={department.id} className="align-top hover:bg-slate-50/70">
                            <td className="px-5 py-4">
                              <div
                                className="flex items-center gap-2 font-semibold text-slate-800"
                                style={{ paddingLeft: `${Math.min(depth, 5) * 18}px` }}
                              >
                                {depth > 0 && <span className="text-slate-300">└</span>}
                                {department.name}
                              </div>
                              {depth === 0 && department.parent_id && !parent && (
                                <span className="mt-1 block text-xs text-amber-700">
                                  Parent unit is not visible
                                </span>
                              )}
                            </td>
                            <td className="max-w-xs px-5 py-4 text-slate-600">
                              {department.description || "—"}
                            </td>
                            <td className="px-5 py-4 text-slate-600">
                              {parent?.name ?? "—"}
                            </td>
                            <td className="px-5 py-4 text-slate-600">
                              {head?.full_name ?? "—"}
                            </td>
                            <td className="px-5 py-4">
                              <span className="font-semibold text-[#101c35]">
                                {membersUnavailable
                                  ? "—"
                                  : memberCounts.get(department.id) ?? 0}
                              </span>
                              {!membersUnavailable && assigned.length > 0 && (
                                <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">
                                  {assigned
                                    .slice(0, 3)
                                    .map((member) => member.full_name)
                                    .join(", ")}
                                  {assigned.length > 3 && ` +${assigned.length - 3} more`}
                                </p>
                              )}
                            </td>
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-3 whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => setViewing(department)}
                                  className="font-medium text-[#42536f] hover:text-[#101c35]"
                                >
                                  View
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openEditForm(department)}
                                  className="font-medium text-[#8a6800] hover:text-[#5f4900]"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void deleteDepartment(department)}
                                  className="font-medium text-red-700 hover:text-red-900"
                                >
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
                  <p>
                    Showing {(currentPage - 1) * pageSize + 1}–
                    {Math.min(currentPage * pageSize, filteredDepartments.length)} of {filteredDepartments.length}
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
            </>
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
                  setDepartments(demoUnits.map((unit) => ({
                    ...unit,
                    description: null,
                    head_member_id: null,
                  })));
                  setDepartmentTotal(demoUnits.length);
                } else {
                  setReloadKey((key) => key + 1);
                }
              }}
            />
          )}
        </div>
      </main>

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