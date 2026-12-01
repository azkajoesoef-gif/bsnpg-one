"use client";

import { useMemo, useState } from "react";
import {
  coreLeadershipPositions,
} from "@/lib/organization-structure";

type ChartDepartment = {
  id: string;
  name: string;
  parent_id: string | null;
  head_member_id: string | null;
};

type ChartMember = {
  id: string;
  full_name: string;
  department_id: string | null;
};

type Props = {
  departments: ChartDepartment[];
  members: ChartMember[];
  parentColumnAvailable: boolean;
  parentColumnMissing: boolean;
  headColumnAvailable: boolean;
  headColumnMissing: boolean;
  membersUnavailable: boolean;
  loading: boolean;
};

export function OrganizationChart({
  departments,
  members,
  parentColumnAvailable,
  parentColumnMissing,
  headColumnAvailable,
  headColumnMissing,
  membersUnavailable,
  loading,
}: Props) {
  const [search, setSearch] = useState("");
  const [expandedIds, setExpandedIds] = useState<Set<string>>(
    () => new Set(departments.map((department) => department.id))
  );

  const { roots, childrenByParent } = useMemo(() => {
    const byId = new Map(departments.map((department) => [department.id, department]));
    const childMap = new Map<string | null, ChartDepartment[]>();

    for (const department of departments) {
      const parentId =
        department.parent_id && byId.has(department.parent_id)
          ? department.parent_id
          : null;
      const siblings = childMap.get(parentId) ?? [];
      siblings.push(department);
      childMap.set(parentId, siblings);
    }

    for (const siblings of childMap.values()) {
      siblings.sort((first, second) => first.name.localeCompare(second.name));
    }

    const rootUnits = childMap.get(null) ?? [];
    return { roots: rootUnits, childrenByParent: childMap };
  }, [departments]);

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
  const matches = (department: ChartDepartment) => {
    const headName = department.head_member_id
      ? memberById.get(department.head_member_id)?.full_name
      : "";
    return `${department.name} ${headName ?? ""}`
      .toLocaleLowerCase()
      .includes(normalizedSearch);
  };

  function hasMatchingDescendant(
    department: ChartDepartment,
    ancestors: Set<string>
  ): boolean {
    if (ancestors.has(department.id)) return false;
    const nextAncestors = new Set(ancestors).add(department.id);
    return (childrenByParent.get(department.id) ?? []).some(
      (child) => matches(child) || hasMatchingDescendant(child, nextAncestors)
    );
  }

  function toggleAll() {
    setExpandedIds((current) =>
      current.size === departments.length
        ? new Set()
        : new Set(departments.map((department) => department.id))
    );
  }

  function renderNode(department: ChartDepartment, ancestors: Set<string>) {
    if (ancestors.has(department.id)) return null;
    const nextAncestors = new Set(ancestors).add(department.id);
    const children = (childrenByParent.get(department.id) ?? []).filter(
      (child) =>
        !normalizedSearch ||
        matches(child) ||
        hasMatchingDescendant(child, nextAncestors)
    );
    const nodeMatches = !normalizedSearch || matches(department);
    if (!nodeMatches && children.length === 0) return null;

    const expanded = normalizedSearch.length > 0 || expandedIds.has(department.id);
    const head = department.head_member_id
      ? memberById.get(department.head_member_id)?.full_name
      : null;

    return (
      <li key={department.id} className="space-y-2">
        <div className="flex min-w-0 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-3 shadow-sm">
          {children.length > 0 ? (
            <button
              type="button"
              aria-expanded={expanded}
              aria-label={`${expanded ? "Collapse" : "Expand"} ${department.name}`}
              onClick={() =>
                setExpandedIds((current) => {
                  const next = new Set(current);
                  if (next.has(department.id)) next.delete(department.id);
                  else next.add(department.id);
                  return next;
                })
              }
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50"
            >
              {expanded ? "−" : "+"}
            </button>
          ) : (
            <span className="h-7 w-7 shrink-0" aria-hidden="true" />
          )}
          <div className="min-w-0 flex-1">
            <p className="break-words font-semibold text-[#101c35]">{department.name}</p>
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
              <span>
                Personnel: {membersUnavailable ? "Unavailable" : memberCounts.get(department.id) ?? 0}
              </span>
              <span>
                Unit head: {headColumnAvailable
                  ? head ?? "Not assigned"
                  : headColumnMissing
                    ? "Not configured"
                    : "Unavailable"}
              </span>
            </div>
          </div>
        </div>
        {expanded && children.length > 0 && (
          <ul className="ml-4 space-y-2 border-l-2 border-[#f4c542]/70 pl-3 sm:ml-8 sm:pl-5">
            {children.map((child) => renderNode(child, nextAncestors))}
          </ul>
        )}
      </li>
    );
  }

  const anyExpanded = expandedIds.size > 0;

  return (
    <div className="space-y-5">
      <section className="rounded-xl border border-slate-200 bg-white p-5 md:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-xl font-bold text-[#101c35]">Organization Chart</h2>
            <p className="mt-1 text-sm text-slate-500">
              Hierarchy and personnel counts from persisted organization relationships.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <label>
              <span className="sr-only">Search organization chart</span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search units or unit heads"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#a67c00] sm:w-64"
              />
            </label>
            <button
              type="button"
              onClick={toggleAll}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
            >
              {anyExpanded ? "Collapse all" : "Expand all"}
            </button>
          </div>
        </div>

        <div className="mt-5 rounded-lg border border-[#f4c542]/50 bg-[#fffdf5] p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#8a6800]">
            Core leadership positions
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {coreLeadershipPositions.map((position) => (
              <span
                key={position}
                className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700"
              >
                {position}
              </span>
            ))}
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Leadership roles are shown separately and are not organization units.
          </p>
        </div>

        {!parentColumnAvailable ? (
          <div role="alert" className="mt-5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
            {parentColumnMissing ? (
              <>The database is missing <code>departments.parent_id</code>; persisted hierarchy cannot be displayed.</>
            ) : (
              <>The app could not verify access to <code>departments.parent_id</code>; the hierarchy is unavailable.</>
            )}
          </div>
        ) : loading ? (
          <p className="py-12 text-center text-sm text-slate-500">Loading organization chart…</p>
        ) : departments.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-500">
            No persisted organization units are available.
          </p>
        ) : roots.length === 0 ? (
          <p className="py-12 text-center text-sm text-amber-800">
            No hierarchy roots were found. Check department parent assignments for a cycle.
          </p>
        ) : (
          <div className="mt-5 rounded-lg border border-slate-300 bg-slate-100 p-3 sm:p-4">
            <p className="mb-3 rounded-md bg-[#101c35] px-4 py-2 text-sm font-semibold text-white">
              Organization
            </p>
            <ul className="space-y-3">
              {roots.map((root) => renderNode(root, new Set()))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}