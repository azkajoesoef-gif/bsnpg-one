"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { signOut } from "@/app/actions/auth";
import { supabase } from "@/lib/supabase";
import { demoTrainings } from "@/lib/prototype-data";
import {
  classifySchemaError,
  type ApiColumn,
  type ApiTable,
  displayColumnName,
  findColumn,
  normalizeSchemaError,
} from "@/lib/academy-schema";

type Row = Record<string, unknown>;
type Tab =
  | "overview"
  | "programs"
  | "participants"
  | "materials"
  | "evaluations"
  | "certificates"
  | "analytics";

type ProgramFieldKey =
  | "title"
  | "description"
  | "category"
  | "trainingType"
  | "startDate"
  | "endDate"
  | "location"
  | "instructor"
  | "capacity"
  | "status"
  | "registrationDeadline";

type ProgramField = {
  key: ProgramFieldKey;
  label: string;
  column: ApiColumn;
};

type LinkedTable = {
  table: ApiTable;
  trainingColumn: ApiColumn;
  memberColumn: ApiColumn;
};

type TableInspection = {
  table: ApiTable | null;
  missingColumns: string[];
  issues: ReturnType<typeof classifySchemaError>[];
};

type LinkedInspection = {
  link: LinkedTable | null;
  issues: ReturnType<typeof classifySchemaError>[];
  message: string;
};

type QueryResult = {
  rows: Row[];
  count: number;
  error: string | null;
};

const pageSize = 10;
const apiPageSize = 500;
const tableNames = [
  { name: "Command Center", icon: "◈", href: "/" },
  { name: "Portal Saksi", icon: "⌖", href: "/portal-saksi" },
  { name: "Personel", icon: "♙", href: "/personel" },
  { name: "Organisasi", icon: "♧", href: "/organisasi" },
  { name: "BSNPG Academy", icon: "▣", href: "/academy" },
  { name: "Kegiatan", icon: "◷", href: "/kegiatan" },
  { name: "Laporan", icon: "▤", href: "/laporan" },
  { name: "Dokumen", icon: "▱", href: "/dokumen" },
  { name: "AI Assistant", icon: "✦", href: "/ai-assistant" },
];

const programFieldAliases: {
  key: ProgramFieldKey;
  label: string;
  aliases: string[];
}[] = [
  { key: "title", label: "Program title", aliases: ["title", "name", "program_name", "training_name"] },
  { key: "description", label: "Description", aliases: ["description", "details", "summary"] },
  { key: "category", label: "Category", aliases: ["category", "program_category"] },
  { key: "trainingType", label: "Training type", aliases: ["training_type", "delivery_mode", "type"] },
  { key: "startDate", label: "Training date", aliases: ["training_date", "start_date", "starts_at", "start_at"] },
  { key: "endDate", label: "End date", aliases: ["end_date", "ends_at", "end_at"] },
  { key: "location", label: "Location", aliases: ["location", "venue"] },
  { key: "instructor", label: "Instructor", aliases: ["instructor", "instructor_name", "trainer"] },
  { key: "capacity", label: "Capacity", aliases: ["capacity", "max_participants", "participant_capacity"] },
  { key: "status", label: "Program status", aliases: ["status", "program_status"] },
  { key: "registrationDeadline", label: "Registration deadline", aliases: ["registration_deadline", "registration_closes_at"] },
];

const metadataColumnNames = new Set([
  "created_at",
  "updated_at",
  "deleted_at",
]);

const demoTrainingTable: ApiTable = {
  name: "trainings",
  primaryKey: "id",
  columns: [
    { name: "id", type: "string", required: false, readOnly: true },
    { name: "title", type: "string", required: true, readOnly: false },
    { name: "description", type: "string", required: false, readOnly: false },
    { name: "training_date", type: "string", format: "date", required: false, readOnly: false },
    { name: "created_at", type: "string", format: "date-time", required: false, readOnly: true },
  ],
};

function valueAsText(value: unknown) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value);
}

function getProgramFields(table: ApiTable | undefined): ProgramField[] {
  if (!table) return [];

  return programFieldAliases.flatMap(({ key, label, aliases }) => {
    const column = findColumn(table, aliases);
    return column ? [{ key, label, column }] : [];
  });
}

function relationColumn(table: ApiTable, targetTable: string) {
  return table.columns.find(
    (column) => column.references?.table.toLowerCase() === targetTable.toLowerCase()
  );
}

async function fetchRows(
  tableName: string,
  columns: string[] = ["*"],
  filter?: { column: string; value: string }
): Promise<QueryResult> {
  const rows: Row[] = [];
  let count = 0;
  const selection = columns.includes("*") ? "*" : columns.join(",");

  for (let from = 0; ; from += apiPageSize) {
    try {
      let query = supabase
        .from(tableName)
        .select(selection, { count: "exact" });
      if (filter) query = query.eq(filter.column, filter.value);

      const { data, error, count: exactCount } = await query.range(
        from,
        from + apiPageSize - 1
      );
      if (error) {
        logSchemaProbeError(`${tableName} row query`, error);
        return { rows: [], count: 0, error: safeSchemaErrorMessage(tableName, error) };
      }

      const batch = (data ?? []) as unknown as Row[];
      rows.push(...batch);
      count = exactCount ?? rows.length;
      if (batch.length < apiPageSize) break;
    } catch (error) {
      logSchemaProbeError(`${tableName} row query`, error);
      return { rows: [], count: 0, error: safeSchemaErrorMessage(tableName, error) };
    }
  }

  return { rows, count, error: null };
}

function inferredColumn(name: string): ApiColumn {
  const normalized = name.toLowerCase();
  const isDate = /(^|_)(date|deadline|at|time)$/.test(normalized);
  const isNumber = /capacity|score|rating|progress|percent|count/.test(normalized);
  const isBoolean = /^(is_|has_|completed$|attended$)/.test(normalized);

  return {
    name,
    type: isBoolean ? "boolean" : isNumber ? "number" : "string",
    format: isDate ? (normalized.endsWith("_at") || normalized.endsWith("_time") ? "date-time" : "date") : undefined,
    required: false,
    readOnly: metadataColumnNames.has(normalized),
  };
}

function describeSchemaIssues(resource: string, issues: ReturnType<typeof classifySchemaError>[]) {
  return issues.map((issue) => {
    if (issue.kind === "permission") {
      return `${resource}: permission denied for the authenticated role (Postgres ${issue.code}). Check this user's RLS policies and GRANTs.`;
    }
    if (issue.kind === "authentication") {
      return `${resource}: Supabase rejected the current session (${issue.code}). Sign in again and retry.`;
    }
    if (issue.kind === "network") {
      return `${resource}: Supabase could not be reached. Check the network and retry.`;
    }
    if (issue.kind === "missing-table") {
      return `${resource}: the required table is missing or not exposed by the Data API (${issue.code}).`;
    }
    if (issue.kind === "missing-column") {
      return `${resource}: a required column is missing (${issue.code}).`;
    }
    if (issue.kind === "missing-relationship") {
      return `${resource}: the required foreign-key relationship is missing (${issue.code}).`;
    }
    return issue.code === "unknown"
      ? `${resource}: Supabase returned an unclassified schema error. Check development logs for the sanitized diagnostic.`
      : `${resource}: Supabase returned an unclassified schema error (${issue.code}). Check development logs for the sanitized diagnostic.`;
  });
}

function redactDiagnostic(value: unknown) {
  if (typeof value !== "string") return undefined;
  return value
    .replace(/Bearer\s+\S+/gi, "Bearer [redacted]")
    .replace(/\bsb_(?:publishable|secret)_[\w-]+/gi, "[redacted-key]")
    .replace(/\beyJ[a-zA-Z0-9._-]{20,}/g, "[redacted-token]");
}

function logSchemaProbeError(resource: string, error: unknown) {
  if (process.env.NODE_ENV !== "development") return;
  const normalized = normalizeSchemaError(error);
  const issue = classifySchemaError(normalized);
  console.error(`[Academy schema probe] ${resource}`, {
    kind: issue.kind,
    code: issue.code,
    status: normalized.status,
    name: normalized.name,
    message: redactDiagnostic(normalized.message),
    details: redactDiagnostic(normalized.details),
    hint: redactDiagnostic(normalized.hint),
  });
}

function safeSchemaErrorMessage(resource: string, error: unknown) {
  const issue = classifySchemaError(error);
  return describeSchemaIssues(resource, [issue])[0] ?? `${resource}: request failed.`;
}

async function inspectTable(
  tableName: string,
  candidateColumns: string[],
  primaryKeyCandidates: string[] = ["id", "uuid"]
): Promise<TableInspection> {
  try {
    const { error: tableError } = await supabase
      .from(tableName)
      .select("*", { head: true, count: "exact" });

    if (tableError) {
      logSchemaProbeError(`${tableName} table probe`, tableError);
      return {
        table: null,
        missingColumns: [],
        issues: [classifySchemaError(tableError)],
      };
    }

    const candidates = Array.from(
      new Set([...primaryKeyCandidates, ...candidateColumns, "created_at", "updated_at"])
    );
    const results = await Promise.all(
      candidates.map(async (column) => ({
        column,
        result: await supabase
          .from(tableName)
          .select(column, { head: true })
          .limit(0),
      }))
    );
    const columns: ApiColumn[] = [];
    const missingColumns: string[] = [];
    const issues: ReturnType<typeof classifySchemaError>[] = [];

    for (const { column, result } of results) {
      if (!result.error) {
        columns.push(inferredColumn(column));
        continue;
      }

      logSchemaProbeError(`${tableName}.${column} column probe`, result.error);
      const issue = classifySchemaError(result.error);
      if (issue.kind === "missing-column") missingColumns.push(column);
      else issues.push(issue);
    }

    const primaryKey = primaryKeyCandidates.find((candidate) =>
      columns.some((column) => column.name === candidate)
    ) ?? null;

    return {
      table: { name: tableName, columns, primaryKey },
      missingColumns,
      issues,
    };
  } catch (error) {
    logSchemaProbeError(`${tableName} schema probe`, error);
    return {
      table: null,
      missingColumns: [],
      issues: [classifySchemaError(error)],
    };
  }
}

const enrollmentTableCandidates = [
  "training_participants",
  "training_enrollments",
  "training_registrations",
  "training_attendees",
  "enrollments",
  "participants",
];

const evaluationTableCandidates = [
  "training_evaluations",
  "training_assessments",
  "training_results",
  "evaluations",
  "assessments",
];

const certificateTableCandidates = [
  "training_certificates",
  "certificates",
  "training_certifications",
  "certifications",
];

async function inspectLinkedTable(
  tableNames: string[],
  columns: string[],
  relationTargets: ("trainings" | "members")[],
  requiredAnyColumns: string[] = []
): Promise<LinkedInspection> {
  const issues: ReturnType<typeof classifySchemaError>[] = [];
  const foundTables: string[] = [];
  const missingColumns: string[] = [];
  const missingRelationships: string[] = [];
  const trainingAliases = ["training_id", "training_uuid", "program_id", "training"];
  const memberAliases = ["member_id", "member_uuid", "personnel_id", "participant_id", "member"];

  for (const name of tableNames) {
    const inspection = await inspectTable(name, [
      ...columns,
      ...(relationTargets.includes("trainings") ? trainingAliases : []),
      ...(relationTargets.includes("members") ? memberAliases : []),
    ]);

    if (!inspection.table) {
      issues.push(...inspection.issues.filter((issue) => issue.kind !== "missing-table"));
      continue;
    }
    foundTables.push(name);

    if (
      requiredAnyColumns.length > 0 &&
      !findColumn(inspection.table, requiredAnyColumns)
    ) {
      missingColumns.push(`${name}.${requiredAnyColumns.join("/")}`);
      continue;
    }

    const trainingColumn = relationTargets.includes("trainings")
      ? findColumn(inspection.table, trainingAliases)
      : undefined;
    const memberColumn = relationTargets.includes("members")
      ? findColumn(inspection.table, memberAliases)
      : undefined;
    if ((relationTargets.includes("trainings") && !trainingColumn) ||
        (relationTargets.includes("members") && !memberColumn)) {
      if (relationTargets.includes("trainings") && !trainingColumn) {
        missingColumns.push(`${name}.${trainingAliases.join("/" )}`);
      }
      if (relationTargets.includes("members") && !memberColumn) {
        missingColumns.push(`${name}.${memberAliases.join("/")}`);
      }
      continue;
    }

    const embeddedRelations = relationTargets.map((target) => `${target}(*)`).join(",");
    let relationError: unknown = null;
    try {
      const result = await supabase
        .from(name)
        .select(embeddedRelations, { head: true })
        .limit(0);
      relationError = result.error;
    } catch (error) {
      relationError = error;
    }

    if (relationError) {
      logSchemaProbeError(`${name} relationship probe`, relationError);
      const issue = classifySchemaError(relationError);
      if (issue.kind === "missing-relationship") missingRelationships.push(name);
      else issues.push(issue);
      continue;
    }

    if (trainingColumn) trainingColumn.references = { table: "trainings", column: "id" };
    if (memberColumn) memberColumn.references = { table: "members", column: "id" };

    return {
      link: {
        table: inspection.table,
        trainingColumn: trainingColumn ?? inferredColumn("training_id"),
        memberColumn: memberColumn ?? inferredColumn("member_id"),
      },
      issues,
      message: "",
    };
  }

  const parts: string[] = [];
  if (issues.some((issue) => issue.kind === "permission")) {
    parts.push(describeSchemaIssues("Related Academy resources", issues.filter((issue) => issue.kind === "permission")).join(" "));
  }
  if (issues.some((issue) => issue.kind === "authentication")) {
    parts.push(describeSchemaIssues("Related Academy resources", issues.filter((issue) => issue.kind === "authentication")).join(" "));
  }
  if (missingColumns.length) {
    parts.push(`Candidate tables were found, but required foreign-key columns are missing: ${missingColumns.join(", ")}.`);
  }
  if (missingRelationships.length) {
    parts.push(`Candidate tables were found, but their foreign-key relationships are missing or unavailable: ${missingRelationships.join(", ")}.`);
  }
  if (!foundTables.length && !issues.length) {
    parts.push(`No candidate table was found among: ${tableNames.join(", ")}.`);
  }

  return { link: null, issues, message: parts.join(" ") };
}

async function inspectActivityTable(): Promise<{ table: ApiTable | null; issues: ReturnType<typeof classifySchemaError>[] }> {
  const issues: ReturnType<typeof classifySchemaError>[] = [];
  const candidates = ["training_activities", "training_events", "training_activity_logs"];
  const foundTables: string[] = [];
  const missingColumns: string[] = [];

  for (const name of candidates) {
    const inspection = await inspectTable(name, [
      "training_id",
      "program_id",
      "activity",
      "activity_name",
      "event",
      "event_type",
      "action",
      "description",
      "details",
      "notes",
      "created_at",
      "occurred_at",
      "activity_date",
      "event_date",
    ]);
    if (!inspection.table) {
      issues.push(...inspection.issues.filter((issue) => issue.kind !== "missing-table"));
      continue;
    }
    foundTables.push(name);

    const trainingColumn = findColumn(inspection.table, ["training_id", "program_id", "training"]);
    const nameColumn = findColumn(inspection.table, ["activity", "activity_name", "event", "event_type", "action"]);
    const dateColumn = findColumn(inspection.table, ["created_at", "occurred_at", "activity_date", "event_date"]);
    if (!trainingColumn || !nameColumn || !dateColumn) {
      if (!trainingColumn) missingColumns.push(`${name}.training_id/program_id`);
      if (!nameColumn) missingColumns.push(`${name}.activity_name/event`);
      if (!dateColumn) missingColumns.push(`${name}.created_at/activity_date`);
      const missing = [
        !trainingColumn ? "training_id/program_id" : "",
        !nameColumn ? "activity/event name" : "",
        !dateColumn ? "activity date" : "",
      ].filter(Boolean);
      issues.push({
        kind: "missing-column",
        code: "candidate_columns_missing",
        message: `${name} is missing ${missing.join(", ")}.`,
      });
      continue;
    }

    let relationError: unknown = null;
    try {
      const result = await supabase.from(name).select("trainings(*)", { head: true }).limit(0);
      relationError = result.error;
    } catch (error) {
      relationError = error;
    }
    if (relationError) {
      logSchemaProbeError(`${name} training relationship probe`, relationError);
      const issue = classifySchemaError(relationError);
      issues.push(issue);
      continue;
    }

    trainingColumn.references = { table: "trainings", column: "id" };
    return { table: inspection.table, issues };
  }

  if (foundTables.length && missingColumns.length) {
    issues.push({
      kind: "missing-column",
      code: "candidate_columns_missing",
      message: `Activity tables were found but required columns are missing: ${missingColumns.join(", ")}.`,
    });
  }

  return { table: null, issues };
}

function getRelationColumns(link: LinkedTable) {
  const preferred = [
    link.table.primaryKey,
    link.trainingColumn.name,
    link.memberColumn.name,
    findColumn(link.table, ["status", "completion_status", "progress_status"])?.name,
    findColumn(link.table, ["attendance_status", "attendance", "attended"])?.name,
    findColumn(link.table, ["progress", "progress_percent", "completion_percent"])?.name,
    findColumn(link.table, ["completed_at", "completion_date", "completed"])?.name,
    findColumn(link.table, ["score", "assessment_score", "evaluation_score"])?.name,
    findColumn(link.table, ["certificate_number", "certificate_code", "issued_at"])?.name,
  ];
  return Array.from(new Set(preferred.filter((name): name is string => Boolean(name))));
}

function completionValue(row: Row, table: ApiTable) {
  const column = findColumn(table, [
    "completion_status",
    "progress_status",
    "status",
    "completed_at",
    "completion_date",
    "completed",
  ]);
  if (!column) return false;
  const value = row[column.name];
  if (typeof value === "boolean") return value;
  if (column.name === "completed_at" || column.name === "completion_date") {
    return Boolean(value);
  }
  return typeof value === "string" && /^(complete|completed|passed)$/i.test(value);
}

function readDate(value: unknown) {
  if (typeof value !== "string") return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDate(value: unknown) {
  const date = readDate(value);
  return date
    ? date.toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta" })
    : "—";
}

function editableProgramFields(fields: ProgramField[], table: ApiTable) {
  return fields.filter(
    ({ column }) =>
      !column.readOnly &&
      column.name !== table.primaryKey &&
      !metadataColumnNames.has(column.name.toLowerCase())
  );
}

function mappedValues(fields: ProgramField[], record: Row | null) {
  return Object.fromEntries(
    fields.map(({ key, column }) => {
      const value = record?.[column.name];
      return [key, valueForInput(value, column)];
    })
  ) as Partial<Record<ProgramFieldKey, string>>;
}

function requiredUnmappedProgramColumns(table: ApiTable, fields: ProgramField[]) {
  const mapped = new Set(fields.map((field) => field.column.name));
  return table.columns.filter(
    (column) =>
      column.required &&
      !column.readOnly &&
      column.name !== table.primaryKey &&
      !mapped.has(column.name) &&
      !metadataColumnNames.has(column.name.toLowerCase())
  );
}

export function AcademyManager({ email }: { email: string }) {
  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [demoMode, setDemoMode] = useState(false);
  const [today, setToday] = useState<Date | null>(null);
  const [programTable, setProgramTable] = useState<ApiTable | null>(null);
  const [enrollmentLink, setEnrollmentLink] = useState<LinkedTable | null>(null);
  const [evaluationLink, setEvaluationLink] = useState<LinkedTable | null>(null);
  const [certificateLink, setCertificateLink] = useState<LinkedTable | null>(null);
  const [programs, setPrograms] = useState<Row[]>([]);
  const [programTotal, setProgramTotal] = useState(0);
  const [enrollments, setEnrollments] = useState<Row[]>([]);
  const [members, setMembers] = useState<Row[]>([]);
  const [enrollmentCount, setEnrollmentCount] = useState<number | null>(null);
  const [evaluationRows, setEvaluationRows] = useState<Row[]>([]);
  const [evaluationError, setEvaluationError] = useState("");
  const [certificateRows, setCertificateRows] = useState<Row[]>([]);
  const [certificateError, setCertificateError] = useState("");
  const [activityTable, setActivityTable] = useState<ApiTable | null>(null);
  const [activityRows, setActivityRows] = useState<Row[]>([]);
  const [activityError, setActivityError] = useState("");
  const [buckets, setBuckets] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [schemaError, setSchemaError] = useState("");
  const [schemaWarnings, setSchemaWarnings] = useState<string[]>([]);
  const [demoReason, setDemoReason] = useState("");
  const [programError, setProgramError] = useState("");
  const [enrollmentError, setEnrollmentError] = useState("");
  const [storageError, setStorageError] = useState("");
  const [notice, setNotice] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedProgramId, setSelectedProgramId] = useState("");
  const [programSearch, setProgramSearch] = useState("");
  const [programStatusFilter, setProgramStatusFilter] = useState("");
  const [programCategoryFilter, setProgramCategoryFilter] = useState("");
  const [programView, setProgramView] = useState<"list" | "grid">("list");
  const [programPage, setProgramPage] = useState(1);
  const [editingProgram, setEditingProgram] = useState<Row | null>(null);
  const [viewingProgram, setViewingProgram] = useState<Row | null>(null);
  const [showProgramForm, setShowProgramForm] = useState(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setToday(new Date()));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    let active = true;

    async function loadAcademy() {
      setLoading(true);
      setSchemaError("");
      setSchemaWarnings([]);
      setDemoReason("");
      setProgramError("");
      setEnrollmentError("");
      setDemoMode(false);
      setEvaluationError("");
      setCertificateError("");
      setActivityError("");

      try {
        const trainingInspection = await inspectTable(
          "trainings",
          programFieldAliases.flatMap((field) => field.aliases),
          ["id", "training_id", "program_id", "uuid"]
        );
        if (!active) return;
        const trainingTable = trainingInspection.table;
        if (!trainingTable) {
          const issues = describeSchemaIssues("Training programs", trainingInspection.issues);
          setDemoMode(true);
          setSchemaError("");
          setDemoReason(issues.join(" ") || "The live trainings schema could not be inspected.");
          setSchemaWarnings([]);
          setProgramTable(demoTrainingTable);
          setPrograms(demoTrainings as unknown as Row[]);
          setProgramTotal(demoTrainings.length);
          setProgramError("");
          setEnrollmentLink(null);
          setEvaluationLink(null);
          setCertificateLink(null);
          setActivityTable(null);
          setEnrollments([]);
          setEnrollmentCount(null);
          setMembers([]);
          setEvaluationRows([]);
          setCertificateRows([]);
          setActivityRows([]);
          setEnrollmentError("Not configured in demo mode; no live participant records are joined to simulated programs.");
          setEvaluationError("Not configured in demo mode; evaluations require a live training record.");
          setCertificateError("Not configured in demo mode; certificate issuance requires a live training record.");
          setActivityError("Not configured in demo mode; recent activity requires a live training record.");
          setEnrollmentLink(null);
          setEvaluationLink(null);
          setCertificateLink(null);
          setActivityTable(null);
          setEnrollments([]);
          setEnrollmentCount(null);
          setMembers([]);
          setEvaluationRows([]);
          setCertificateRows([]);
          setActivityRows([]);
          setEnrollmentError("Not configured in the confirmed schema; no participant table is assumed.");
          setEvaluationError("Not configured in the confirmed schema; no evaluation table is assumed.");
          setCertificateError("Not configured in the confirmed schema; no certificate table is assumed.");
          setActivityError("Not configured in the confirmed schema; no training activity table is assumed.");
          return;
        }

        setProgramTable(trainingTable);
        const enrollmentInspection = await inspectLinkedTable(
          enrollmentTableCandidates,
          [
            "status",
            "completion_status",
            "progress_status",
            "progress",
            "attendance_status",
            "attendance",
            "attended",
            "completed_at",
            "completion_date",
            "completed",
            "score",
            "assessment_score",
            "evaluation_score",
            "certificate_number",
            "certificate_code",
            "issued_at",
          ],
          ["trainings", "members"]
        );
        const evaluationInspection = await inspectLinkedTable(
          evaluationTableCandidates,
          ["score", "assessment_score", "evaluation_score", "rating", "notes", "feedback", "result", "status"],
          ["trainings", "members"],
          ["score", "assessment_score", "evaluation_score", "rating"]
        );
        const certificateInspection = await inspectLinkedTable(
          certificateTableCandidates,
          ["certificate_number", "certificate_code", "issued_at", "issue_date", "status", "completion_status"],
          ["trainings", "members"],
          ["certificate_number", "certificate_code", "issued_at", "issue_date"]
        );
        const activityInspection = await inspectActivityTable();
        if (!active) return;

        const enrollment = enrollmentInspection.link;
        const evaluation = evaluationInspection.link;
        const certificate = certificateInspection.link;
        const activity = activityInspection.table;

        const schemaIssues = describeSchemaIssues(
          "Training programs",
          trainingInspection.issues
        );
        setSchemaError(Array.from(new Set(schemaIssues)).join(" "));

        const mappedProgramFields = getProgramFields(trainingTable);
        const missingProgramFields = programFieldAliases
          .filter((field) =>
            !mappedProgramFields.some((mapped) => mapped.key === field.key) &&
            field.aliases.every((alias) => trainingInspection.missingColumns.includes(alias))
          )
          .map((field) => field.label);
        setSchemaWarnings(
          missingProgramFields.length
            ? [`Optional program fields not available: ${missingProgramFields.join(", ")}.`]
            : []
        );

        setEnrollmentError(
          enrollment
            ? ""
            : enrollmentInspection.message ||
              "No recognized enrollment resource with verified foreign keys to trainings and members was found."
        );
        setEvaluationError(
          evaluation
            ? ""
            : evaluationInspection.message ||
              "No recognized evaluation resource with verified training and member relationships was found."
        );
        setCertificateError(
          certificate
            ? ""
            : certificateInspection.message ||
              "No recognized certificate resource with verified training and member relationships was found."
        );
        setActivityError(
          activity
            ? ""
            : describeSchemaIssues("Training activity", activityInspection.issues).join(" ")
        );

        setEnrollmentLink(enrollment);
        setEvaluationLink(evaluation);
        setCertificateLink(certificate);
        setActivityTable(activity);

        const programColumns = Array.from(
          new Set(
            [
              trainingTable.primaryKey,
              ...getProgramFields(trainingTable).map((field) => field.column.name),
              findColumn(trainingTable, ["created_at", "updated_at"])?.name,
            ].filter((name): name is string => Boolean(name))
          )
        );
        const programResult = programColumns.length
          ? await fetchRows(trainingTable.name, programColumns)
          : { rows: [], count: 0, error: "No recognized program fields are exposed by the training schema." };
        if (!active) return;
        if (programResult.error) {
          // Keep the detected live schema and never disguise a failed live query as demo data.
          setPrograms([]);
          setProgramTotal(0);
          setProgramError(programResult.error);
          setSchemaWarnings([]);
        } else {
          setPrograms(programResult.rows);
          setProgramTotal(programResult.count);
          setProgramError("");
        }

        if (enrollment) {
          const enrollmentResult = await fetchRows(
            enrollment.table.name,
            getRelationColumns(enrollment)
          );
          if (!active) return;
          if (enrollmentResult.error) {
            setEnrollmentError(`Enrollment data could not be loaded: ${enrollmentResult.error}`);
            setEnrollments([]);
            setEnrollmentCount(null);
          } else {
            setEnrollments(enrollmentResult.rows);
            setEnrollmentCount(enrollmentResult.count);
          }

          const memberResult = await fetchRows("members", ["id", "full_name"]);
          if (!active) return;
          if (memberResult.error) {
            setEnrollmentError(
              (current) => current || `Personnel names could not be loaded: ${memberResult.error}`
            );
            setMembers([]);
          } else {
            setMembers(memberResult.rows);
          }
        } else {
          setEnrollments([]);
          setEnrollmentCount(null);
          setMembers([]);
        }

        if (evaluation) {
          const result = await fetchRows(evaluation.table.name, getRelationColumns(evaluation));
          if (active) {
            setEvaluationRows(result.rows);
            setEvaluationError(result.error ?? "");
          }
        } else {
          setEvaluationRows([]);
          setEvaluationError("");
        }

        if (certificate) {
          const result = await fetchRows(certificate.table.name, getRelationColumns(certificate));
          if (active) {
            setCertificateRows(result.rows);
            setCertificateError(result.error ?? "");
          }
        } else {
          setCertificateRows([]);
          setCertificateError("");
        }

        if (activity) {
          const activityColumns = [
            activity.primaryKey,
            relationColumn(activity, "trainings")?.name,
            findColumn(activity, ["activity", "activity_name", "event", "event_type", "action"])?.name,
            findColumn(activity, ["description", "details", "notes"])?.name,
            findColumn(activity, ["created_at", "occurred_at", "activity_date", "event_date"])?.name,
          ].filter((name): name is string => Boolean(name));
          const result = await fetchRows(activity.name, Array.from(new Set(activityColumns)));
          if (active) {
            setActivityRows(result.rows);
            setActivityError(result.error ?? "");
          }
        } else {
          setActivityRows([]);
          setActivityError("");
        }

        try {
          const bucketResult = await supabase.storage.listBuckets();
          if (!active) return;
          if (bucketResult.error) {
            logSchemaProbeError("Storage bucket listing", bucketResult.error);
            setStorageError(safeSchemaErrorMessage("Storage bucket listing", bucketResult.error));
            setBuckets([]);
          } else {
            setBuckets((bucketResult.data ?? []).map(({ id, name }) => ({ id, name })));
            setStorageError("");
          }
        } catch (error) {
          if (!active) return;
          logSchemaProbeError("Storage bucket listing", error);
          setStorageError(safeSchemaErrorMessage("Storage bucket listing", error));
          setBuckets([]);
        }
      } catch (error) {
        if (!active) return;
        logSchemaProbeError("Academy schema discovery", error);
        setSchemaError(safeSchemaErrorMessage("Academy schema discovery", error));
        setPrograms([]);
        setProgramTotal(0);
        setEnrollments([]);
        setEnrollmentCount(null);
        setMembers([]);
        setEvaluationRows([]);
        setCertificateRows([]);
        setActivityRows([]);
        setProgramError("Academy data could not be loaded.");
        setEnrollmentError("Enrollment data could not be loaded.");
        setEvaluationError("Evaluation data could not be loaded.");
        setCertificateError("Certificate data could not be loaded.");
        setActivityError("Activity data could not be loaded.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadAcademy();
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const programFields = useMemo(() => getProgramFields(programTable ?? undefined), [programTable]);
  const titleField = programFields.find((field) => field.key === "title");
  const categoryField = programFields.find((field) => field.key === "category");
  const statusField = programFields.find((field) => field.key === "status");
  const startDateField = programFields.find((field) => field.key === "startDate");
  const unmappedRequiredColumns = programTable
    ? requiredUnmappedProgramColumns(programTable, programFields)
    : [];
  const canWritePrograms = Boolean(
    programTable?.primaryKey &&
      titleField &&
      unmappedRequiredColumns.length === 0
  );

  const activeProgramId =
    selectedProgramId ||
    (programs.length && programTable?.primaryKey
      ? String(programs[0][programTable.primaryKey] ?? "")
      : "");

  const statuses = Array.from(
    new Set(
      statusField
        ? programs.map((program) => String(program[statusField.column.name] ?? "").trim()).filter(Boolean)
        : []
    )
  ).sort();
  const categories = Array.from(
    new Set(
      categoryField
        ? programs.map((program) => String(program[categoryField.column.name] ?? "").trim()).filter(Boolean)
        : []
    )
  ).sort();
  const normalizedProgramSearch = programSearch.trim().toLocaleLowerCase();
  const filteredPrograms = programs.filter((program) => {
    const matchesText =
      !normalizedProgramSearch ||
      programFields.some((field) =>
        String(program[field.column.name] ?? "")
          .toLocaleLowerCase()
          .includes(normalizedProgramSearch)
      );
    const status = statusField ? String(program[statusField.column.name] ?? "") : "";
    const category = categoryField ? String(program[categoryField.column.name] ?? "") : "";
    return (
      matchesText &&
      (!programStatusFilter || status === programStatusFilter) &&
      (!programCategoryFilter || category === programCategoryFilter)
    );
  });
  const programPageCount = Math.max(1, Math.ceil(filteredPrograms.length / pageSize));
  const currentProgramPage = Math.min(programPage, programPageCount);
  const visiblePrograms = filteredPrograms.slice(
    (currentProgramPage - 1) * pageSize,
    currentProgramPage * pageSize
  );

  const completionField = enrollmentLink
    ? findColumn(enrollmentLink.table, [
        "completion_status",
        "progress_status",
        "status",
        "completed_at",
        "completion_date",
        "completed",
      ])
    : undefined;
  const completedParticipants = completionField && enrollmentCount !== null && !enrollmentError
    ? enrollments.filter((record) => completionValue(record, enrollmentLink!.table)).length
    : null;
  const upcomingPrograms = startDateField && today
    ? programs.filter((program) => {
        const date = readDate(program[startDateField.column.name]);
        return date !== null && date >= new Date(today.toDateString());
      })
    : [];
  const upcomingCount = startDateField && today && !programError
    ? upcomingPrograms.length
    : null;

  const programsByStatus = new Map<string, number>();
  if (statusField) {
    for (const program of programs) {
      const status = String(program[statusField.column.name] ?? "Unspecified").trim() || "Unspecified";
      programsByStatus.set(status, (programsByStatus.get(status) ?? 0) + 1);
    }
  }

  async function saveProgram(values: Partial<Record<ProgramFieldKey, string>>) {
    if (!programTable || !programTable.primaryKey || !titleField) {
      return "Program schema is not writable without a verified title and primary key.";
    }

    const payload: Row = {};
    for (const field of programFields) {
      const rawValue = values[field.key]?.trim() ?? "";
      if (!rawValue) {
        if (field.column.required && field.key === "title") {
          return "Program title is required.";
        }
        continue;
      }

      if (field.key === "capacity") {
        const capacity = Number(rawValue);
        if (!Number.isInteger(capacity) || capacity < 1) {
          return "Capacity must be a positive whole number.";
        }
        payload[field.column.name] = capacity;
      } else if (field.key === "startDate" || field.key === "endDate" || field.key === "registrationDeadline") {
        payload[field.column.name] =
          field.column.format?.includes("time") && rawValue.length === 16
            ? new Date(rawValue).toISOString()
            : rawValue;
      } else {
        payload[field.column.name] = rawValue;
      }
    }

    const start = startDateField ? values.startDate : undefined;
    const end = programFields.find((field) => field.key === "endDate")
      ? values.endDate
      : undefined;
    if (start && end && new Date(start) > new Date(end)) {
      return "End date must be on or after the start date.";
    }

    try {
      const query = editingProgram
        ? supabase
            .from(programTable.name)
            .update(payload)
            .eq(programTable.primaryKey!, editingProgram[programTable.primaryKey!])
        : supabase.from(programTable.name).insert(payload);
      const { data, error } = await query.select(programTable.primaryKey).maybeSingle();
      if (error) return error.message;
      if (!data) return "No program record was returned. Check access and try again.";

      setNotice(editingProgram ? "Training program updated." : "Training program created.");
      setShowProgramForm(false);
      setEditingProgram(null);
      setReloadKey((key) => key + 1);
      return null;
    } catch (error) {
      return error instanceof Error ? error.message : "Training program could not be saved.";
    }
  }

  async function deleteProgram(program: Row) {
    if (!programTable?.primaryKey) return;
    const title = titleField ? String(program[titleField.column.name] ?? "this program") : "this program";
    if (!window.confirm(`Delete ${title}? This cannot be undone.`)) return;

    setNotice("");
    try {
      const { data, error } = await supabase
        .from(programTable.name)
        .delete()
        .eq(programTable.primaryKey, program[programTable.primaryKey])
        .select(programTable.primaryKey)
        .maybeSingle();

      if (error) {
        setProgramError(`Program could not be deleted: ${error.message}`);
        return;
      }
      if (!data) {
        setProgramError("No program was deleted. Check access and try again.");
        return;
      }

      setProgramError("");
      setNotice("Training program deleted.");
      setReloadKey((key) => key + 1);
    } catch (error) {
      setProgramError(
        error instanceof Error ? error.message : "Program could not be deleted."
      );
    }
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: "overview", label: "Dashboard" },
    { id: "programs", label: "Programs" },
    { id: "participants", label: "Participants" },
    { id: "materials", label: "Learning Materials" },
    { id: "evaluations", label: "Evaluations" },
    { id: "certificates", label: "Certificates" },
    { id: "analytics", label: "Analytics" },
  ];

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
          {tableNames.map((item) => {
            const className = `flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${
              item.name === "BSNPG Academy"
                ? "bg-[#f4c542] font-semibold text-[#101c35]"
                : "text-slate-300 hover:bg-white/5"
            }`;
            return item.href ? (
              <Link key={item.name} href={item.href} className={className}>
                <span className="w-6 text-lg">{item.icon}</span>
                {item.name}
              </Link>
            ) : null;
          })}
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
            <h2 className="text-xl font-bold">BSNPG Academy</h2>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-3 sm:flex">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#101c35] font-bold text-white">
                {email ? email[0].toUpperCase() : "U"}
              </div>
              <span className="hidden max-w-48 truncate text-sm text-slate-600 lg:block">{email}</span>
            </div>
            <form action={signOut}>
              <button type="submit" className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50">
                Sign out
              </button>
            </form>
          </div>
        </header>

        <div className="mx-auto max-w-[1600px] p-5 md:p-10">
          <div className="mb-7">
            <p className="mb-2 text-sm text-slate-500">Learning &amp; Development</p>
            <h1 className="text-3xl font-bold tracking-tight">BSNPG Academy</h1>
            <p className="mt-2 text-sm text-slate-500">
              Manage training programs, participation, learning records and completion.
            </p>
          </div>

          <div className="mb-6 overflow-x-auto border-b border-slate-200">
            <div className="flex min-w-max gap-1" role="tablist" aria-label="Academy sections">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`border-b-2 px-4 py-3 text-sm font-medium transition ${
                    activeTab === tab.id
                      ? "border-[#f4c542] text-[#101c35]"
                      : "border-transparent text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {notice && (
            <div role="status" className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              {notice}
            </div>
          )}
          {schemaError && (
            <div role="alert" className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {schemaError}
            </div>
          )}
          {schemaWarnings.map((warning) => (
            <div key={warning} className="mb-5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
              {warning}
            </div>
          ))}

          {activeTab === "overview" && (
            <AcademyOverview
              loading={loading}
              programAvailable={Boolean(programTable) && !programError}
              dateReady={today !== null}
              programTotal={programTotal}
              enrollmentCount={enrollmentCount}
              completedParticipants={completedParticipants}
              upcomingCount={upcomingCount}
              statusField={statusField}
              statusCounts={programsByStatus}
              recentActivityTable={activityTable}
              recentActivityRows={activityRows}
              recentActivityError={activityError}
              programError={programError}
              enrollmentError={enrollmentError}
            />
          )}

          {activeTab === "programs" && (
            <ProgramsPanel
              loading={loading}
              table={programTable}
              fields={programFields}
              titleField={titleField}
              categoryField={categoryField}
              statusField={statusField}
              programs={programs}
              visiblePrograms={visiblePrograms}
              page={currentProgramPage}
              pageCount={programPageCount}
              error={programError || schemaError}
              canWrite={canWritePrograms}
              unmappedRequired={unmappedRequiredColumns}
              search={programSearch}
              statusFilter={programStatusFilter}
              categoryFilter={programCategoryFilter}
              statuses={statuses}
              categories={categories}
              view={programView}
              onSearch={(value) => {
                setProgramSearch(value);
                setProgramPage(1);
              }}
              onStatusFilter={(value) => {
                setProgramStatusFilter(value);
                setProgramPage(1);
              }}
              onCategoryFilter={(value) => {
                setProgramCategoryFilter(value);
                setProgramPage(1);
              }}
              onView={setProgramView}
              onPage={setProgramPage}
              onAdd={() => {
                setEditingProgram(null);
                setShowProgramForm(true);
              }}
              onEdit={(program) => {
                setEditingProgram(program);
                setShowProgramForm(true);
              }}
              onDetails={setViewingProgram}
              onDelete={(program) => void deleteProgram(program)}
            />
          )}

          {activeTab === "participants" && (
            <ParticipantsPanel
              link={enrollmentLink}
              rows={enrollments}
              members={members}
              programs={programs}
              programTable={programTable}
              selectedProgramId={activeProgramId}
              onProgram={setSelectedProgramId}
              error={enrollmentError}
              onChange={() => setReloadKey((key) => key + 1)}
              onNotice={setNotice}
            />
          )}

          {activeTab === "materials" && (
            <MaterialsPanel
              buckets={buckets}
              programs={programs}
              programTable={programTable}
              selectedProgramId={activeProgramId}
              onProgram={setSelectedProgramId}
              storageError={storageError}
            />
          )}

          {activeTab === "evaluations" && (
            <LinkedRecordsPanel
              title="Training evaluations"
              description="Record assessment scores and evaluation notes against an enrolled participant."
              kind="evaluation"
              link={evaluationLink}
              rows={evaluationRows}
              loadError={evaluationError}
              programs={programs}
              programTable={programTable}
              members={members}
              selectedProgramId={activeProgramId}
              onProgram={setSelectedProgramId}
              onChange={() => setReloadKey((key) => key + 1)}
              onNotice={setNotice}
            />
          )}

          {activeTab === "certificates" && (
            <LinkedRecordsPanel
              title="Certificate records"
              description="Record certificate issuance only after an authorized person explicitly confirms it. No certificates are generated automatically."
              kind="certificate"
              link={certificateLink}
              rows={certificateRows}
              loadError={certificateError}
              programs={programs}
              programTable={programTable}
              members={members}
              selectedProgramId={activeProgramId}
              onProgram={setSelectedProgramId}
              onChange={() => setReloadKey((key) => key + 1)}
              onNotice={setNotice}
            />
          )}

          {activeTab === "analytics" && (
            <AnalyticsPanel
              programs={programs}
              programTotal={programTotal}
              enrollmentCount={enrollmentCount}
              completedParticipants={completedParticipants}
              statusCounts={programsByStatus}
              statusAvailable={Boolean(statusField)}
              programError={programError}
              enrollmentError={enrollmentError}
            />
          )}
        </div>
      </main>

      {showProgramForm && programTable && (
        <ProgramForm
          key={editingProgram ? String(editingProgram[programTable.primaryKey ?? "id"]) : "new"}
          table={programTable}
          fields={editableProgramFields(programFields, programTable)}
          titleField={titleField}
          unmappedRequired={unmappedRequiredColumns}
          record={editingProgram}
          onClose={() => setShowProgramForm(false)}
          onSave={saveProgram}
        />
      )}

      {viewingProgram && programTable && (
        <ProgramDetails
          record={viewingProgram}
          fields={programFields}
          onClose={() => setViewingProgram(null)}
          onEdit={() => {
            setEditingProgram(viewingProgram);
            setViewingProgram(null);
            setShowProgramForm(true);
          }}
        />
      )}
    </div>
  );
}

function Metric({
  label,
  value,
  detail,
}: {
  label: string;
  value: string | number;
  detail?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-3 text-3xl font-bold text-[#101c35]">{value}</p>
      {detail && <p className="mt-2 text-xs text-slate-400">{detail}</p>}
    </div>
  );
}

function AcademyOverview({
  loading,
  programAvailable,
  dateReady,
  programTotal,
  enrollmentCount,
  completedParticipants,
  upcomingCount,
  statusField,
  statusCounts,
  recentActivityTable,
  recentActivityRows,
  recentActivityError,
  programError,
  enrollmentError,
}: {
  loading: boolean;
  programAvailable: boolean;
  dateReady: boolean;
  programTotal: number;
  enrollmentCount: number | null;
  completedParticipants: number | null;
  upcomingCount: number | null;
  statusField?: ProgramField;
  statusCounts: Map<string, number>;
  recentActivityTable: ApiTable | null;
  recentActivityRows: Row[];
  recentActivityError: string;
  programError: string;
  enrollmentError: string;
}) {
  const activityNameField = recentActivityTable
    ? findColumn(recentActivityTable, ["activity", "activity_name", "event", "event_type", "action"])
    : undefined;
  const activityDateField = recentActivityTable
    ? findColumn(recentActivityTable, ["created_at", "occurred_at", "activity_date", "event_date"])
    : undefined;
  const activityDetailField = recentActivityTable
    ? findColumn(recentActivityTable, ["description", "details", "notes"])
    : undefined;
  const recentActivities = [...recentActivityRows]
    .sort((first, second) =>
      (readDate(second[activityDateField?.name ?? ""])?.getTime() ?? 0) -
      (readDate(first[activityDateField?.name ?? ""])?.getTime() ?? 0)
    )
    .slice(0, 5);

  return (
    <div className="space-y-6">
      {(programError || enrollmentError) && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {[programError, enrollmentError].filter(Boolean).join(" ")}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Training programs" value={loading ? "…" : programAvailable ? programTotal.toLocaleString("id-ID") : "—"} />
        <Metric
          label="Enrolled participants"
          value={loading ? "…" : enrollmentCount === null ? "—" : enrollmentCount.toLocaleString("id-ID")}
          detail={enrollmentCount === null ? "Enrollment schema not available" : undefined}
        />
        <Metric
          label="Completed participants"
          value={loading ? "…" : completedParticipants === null ? "—" : completedParticipants.toLocaleString("id-ID")}
          detail={completedParticipants === null ? "Completion field not available" : undefined}
        />
        <Metric label="Upcoming programs" value={loading || !dateReady ? "…" : !programAvailable || upcomingCount === null ? "—" : upcomingCount.toLocaleString("id-ID")} />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <section className="xl:col-span-2 rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <h2 className="font-bold text-slate-900">Recent training activities</h2>
              <p className="mt-1 text-sm text-slate-500">
                {recentActivityTable
                  ? `Recent event records from ${recentActivityTable.name}.`
                  : "Not configured: no training activity log table is exposed in the current schema."}
              </p>
            </div>
          </div>
          {recentActivityError && <p role="alert" className="mb-3 text-sm text-red-700">{recentActivityError}</p>}
          {loading ? (
            <p className="py-10 text-center text-sm text-slate-500">Loading training activity…</p>
          ) : !recentActivityTable ? (
            <p className="py-10 text-center text-sm text-slate-500">Not configured: recent activity requires a related activity resource.</p>
          ) : recentActivities.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              No training activity is available yet.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {recentActivities.map((activity, index) => {
                const title = activityNameField ? valueAsText(activity[activityNameField.name]) : "Training activity";
                return (
                  <li key={String(activity[recentActivityTable.primaryKey ?? "id"] ?? index)} className="flex flex-col justify-between gap-2 py-4 sm:flex-row sm:items-center">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-800">{title}</p>
                      {activityDetailField && <p className="mt-1 truncate text-xs text-slate-500">{valueAsText(activity[activityDetailField.name])}</p>}
                    </div>
                    <span className="shrink-0 text-xs text-slate-500">
                      {activityDateField ? formatDate(activity[activityDateField.name]) : "Date not available"}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
          <h2 className="font-bold text-slate-900">Program status overview</h2>
          <p className="mt-1 text-sm text-slate-500">
            {statusField ? `Grouped by ${statusField.label.toLowerCase()}.` : "No program status column is exposed."}
          </p>
          {!statusField ? (
            <p className="mt-6 rounded-lg bg-slate-50 p-4 text-sm text-slate-600">
              Status distribution requires a status field in the training schema.
            </p>
          ) : statusCounts.size === 0 ? (
            <p className="mt-6 text-sm text-slate-500">No status values are available.</p>
          ) : (
            <ul className="mt-5 space-y-3">
              {Array.from(statusCounts.entries()).map(([status, count]) => (
                <li key={status} className="flex items-center justify-between gap-4">
                  <span className="truncate text-sm text-slate-600">{status}</span>
                  <span className="rounded-full bg-[#f4c542]/20 px-3 py-1 text-sm font-semibold text-[#101c35]">
                    {count}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function ProgramsPanel({
  loading,
  table,
  fields,
  titleField,
  categoryField,
  statusField,
  programs,
  visiblePrograms,
  page,
  pageCount,
  error,
  canWrite,
  unmappedRequired,
  search,
  statusFilter,
  categoryFilter,
  statuses,
  categories,
  view,
  onSearch,
  onStatusFilter,
  onCategoryFilter,
  onView,
  onPage,
  onAdd,
  onEdit,
  onDetails,
  onDelete,
}: {
  loading: boolean;
  table: ApiTable | null;
  fields: ProgramField[];
  titleField?: ProgramField;
  categoryField?: ProgramField;
  statusField?: ProgramField;
  programs: Row[];
  visiblePrograms: Row[];
  page: number;
  pageCount: number;
  error: string;
  canWrite: boolean;
  unmappedRequired: ApiColumn[];
  search: string;
  statusFilter: string;
  categoryFilter: string;
  statuses: string[];
  categories: string[];
  view: "list" | "grid";
  onSearch: (value: string) => void;
  onStatusFilter: (value: string) => void;
  onCategoryFilter: (value: string) => void;
  onView: (value: "list" | "grid") => void;
  onPage: (value: number | ((current: number) => number)) => void;
  onAdd: () => void;
  onEdit: (program: Row) => void;
  onDetails: (program: Row) => void;
  onDelete: (program: Row) => void;
}) {
  const titleColumn = titleField?.column.name;
  const pk = table?.primaryKey;

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="text-xl font-bold text-[#101c35]">Training programs</h2>
            <p className="mt-1 text-sm text-slate-500">
              {table ? `${programs.length.toLocaleString("id-ID")} loaded program records.` : "Training schema unavailable."}
          </p>
        </div>
        <button
          type="button"
          onClick={onAdd}
          disabled={!canWrite}
          className="rounded-xl bg-[#101c35] px-4 py-3 text-sm font-medium text-white hover:bg-[#1b2d50] disabled:cursor-not-allowed disabled:opacity-50"
        >
          + Create program
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}
      {!titleField && table && (
        <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          No recognized program title column was found. Detected columns: {table.columns.map((column) => column.name).join(", ") || "none"}.
        </div>
      )}
      {unmappedRequired.length > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          Program creation is disabled until required schema fields are mapped: {unmappedRequired.map((column) => column.name).join(", ")}.
        </div>
      )}

      <div className="flex flex-col gap-3 border-y border-slate-200 bg-white p-4 md:flex-row md:items-center">
        <label className="min-w-0 flex-1">
          <span className="sr-only">Search training programs</span>
          <input
            type="search"
            value={search}
            onChange={(event) => onSearch(event.target.value)}
            placeholder="Search training programs"
            className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#a67c00]"
          />
        </label>
        {statusField && (
          <label>
            <span className="sr-only">Filter program status</span>
            <select value={statusFilter} onChange={(event) => onStatusFilter(event.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm md:w-44">
              <option value="">All statuses</option>
              {statuses.map((status) => <option key={status}>{status}</option>)}
            </select>
          </label>
        )}
        {categoryField && (
          <label>
            <span className="sr-only">Filter program category</span>
            <select value={categoryFilter} onChange={(event) => onCategoryFilter(event.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm md:w-48">
              <option value="">All categories</option>
              {categories.map((category) => <option key={category}>{category}</option>)}
            </select>
          </label>
        )}
        <div className="flex shrink-0 rounded-lg border border-slate-200 p-1" role="group" aria-label="Program display">
          <button type="button" onClick={() => onView("list")} aria-pressed={view === "list"} className={`rounded-md px-3 py-1.5 text-sm ${view === "list" ? "bg-[#101c35] text-white" : "text-slate-600"}`}>List</button>
          <button type="button" onClick={() => onView("grid")} aria-pressed={view === "grid"} className={`rounded-md px-3 py-1.5 text-sm ${view === "grid" ? "bg-[#101c35] text-white" : "text-slate-600"}`}>Grid</button>
        </div>
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center text-sm text-slate-500">Loading training programs…</div>
      ) : error ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center text-sm text-slate-600">
          Program records are unavailable; this is not an empty program list.
        </div>
      ) : visiblePrograms.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center">
          <h3 className="font-semibold text-slate-800">{programs.length ? "No matching programs" : "No training programs yet"}</h3>
          <p className="mt-2 text-sm text-slate-500">{programs.length ? "Change the search or filters." : "Programs appear here when available in the training database."}</p>
        </div>
      ) : view === "list" ? (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Program</th>
                  {categoryField && <th className="px-5 py-3 font-semibold">Category</th>}
                  {fields.find((field) => field.key === "startDate") && <th className="px-5 py-3 font-semibold">Start</th>}
                  {fields.find((field) => field.key === "endDate") && <th className="px-5 py-3 font-semibold">End</th>}
                  {statusField && <th className="px-5 py-3 font-semibold">Status</th>}
                  <th className="px-5 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visiblePrograms.map((program, index) => (
                  <tr key={String((pk && program[pk]) ?? index)} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-800">{titleColumn ? valueAsText(program[titleColumn]) : "Training program"}</p>
                      {fields.find((field) => field.key === "description") && (
                        <p className="mt-1 max-w-md truncate text-xs text-slate-500">{valueAsText(program[fields.find((field) => field.key === "description")!.column.name])}</p>
                      )}
                    </td>
                    {categoryField && <td className="px-5 py-4 text-slate-600">{valueAsText(program[categoryField.column.name])}</td>}
                    {fields.find((field) => field.key === "startDate") && <td className="px-5 py-4 text-slate-600">{formatDate(program[fields.find((field) => field.key === "startDate")!.column.name])}</td>}
                    {fields.find((field) => field.key === "endDate") && <td className="px-5 py-4 text-slate-600">{formatDate(program[fields.find((field) => field.key === "endDate")!.column.name])}</td>}
                    {statusField && <td className="px-5 py-4"><span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700">{valueAsText(program[statusField.column.name])}</span></td>}
                    <td className="px-5 py-4">
                      <div className="flex gap-3 whitespace-nowrap">
                        <button type="button" onClick={() => onDetails(program)} className="font-medium text-[#42536f] hover:text-[#101c35]">View</button>
                        <button type="button" disabled={!canWrite} onClick={() => onEdit(program)} className="font-medium text-[#8a6800] disabled:opacity-40">Edit</button>
                        <button type="button" disabled={!table?.primaryKey} onClick={() => onDelete(program)} className="font-medium text-red-700 disabled:opacity-40">Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ProgramPagination page={page} pageCount={pageCount} onPage={onPage} total={programs.length} />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {visiblePrograms.map((program, index) => (
              <article key={String((pk && program[pk]) ?? index)} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-bold text-[#101c35]">{titleColumn ? valueAsText(program[titleColumn]) : "Training program"}</h3>
                  {statusField && <span className="shrink-0 rounded-full bg-[#f4c542]/20 px-2.5 py-1 text-xs text-[#101c35]">{valueAsText(program[statusField.column.name])}</span>}
                </div>
                {categoryField && <p className="mt-2 text-xs font-medium uppercase tracking-wide text-[#8a6800]">{valueAsText(program[categoryField.column.name])}</p>}
                {fields.find((field) => field.key === "description") && <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">{valueAsText(program[fields.find((field) => field.key === "description")!.column.name])}</p>}
                <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-500">
                  {fields.filter((field) => field.key === "startDate" || field.key === "location").map((field) => <span key={field.key}>{field.label}: {field.key === "startDate" ? formatDate(program[field.column.name]) : valueAsText(program[field.column.name])}</span>)}
                </div>
                <div className="mt-5 flex gap-3 border-t border-slate-100 pt-4 text-sm">
                  <button type="button" onClick={() => onDetails(program)} className="font-medium text-[#42536f]">Details</button>
                  <button type="button" disabled={!canWrite} onClick={() => onEdit(program)} className="font-medium text-[#8a6800] disabled:opacity-40">Edit</button>
                  <button type="button" disabled={!table?.primaryKey} onClick={() => onDelete(program)} className="font-medium text-red-700 disabled:opacity-40">Delete</button>
                </div>
              </article>
            ))}
          </div>
          <ProgramPagination page={page} pageCount={pageCount} onPage={onPage} total={programs.length} />
        </>
      )}
    </div>
  );
}

function ProgramPagination({
  page,
  pageCount,
  total,
  onPage,
}: {
  page: number;
  pageCount: number;
  total: number;
  onPage: (value: number | ((current: number) => number)) => void;
}) {
  return (
    <div className="flex flex-col justify-between gap-3 border-t border-slate-100 px-5 py-4 text-sm text-slate-500 sm:flex-row sm:items-center">
      <span>{total} program records</span>
      <div className="flex items-center gap-2">
        <button type="button" disabled={page === 1} onClick={() => onPage((current) => Math.max(1, current - 1))} className="rounded-lg border border-slate-200 px-3 py-2 disabled:opacity-40">Previous</button>
        <span className="min-w-16 text-center">{page} / {pageCount}</span>
        <button type="button" disabled={page === pageCount} onClick={() => onPage((current) => Math.min(pageCount, current + 1))} className="rounded-lg border border-slate-200 px-3 py-2 disabled:opacity-40">Next</button>
      </div>
    </div>
  );
}

function columnInputType(column: ApiColumn) {
  if (column.format === "date") return "date";
  if (column.format?.includes("time")) return "datetime-local";
  if (column.type === "integer" || column.type === "number") return "number";
  return "text";
}

function valueForInput(value: unknown, column: ApiColumn) {
  if (value === null || value === undefined) return "";
  const text = String(value);
  if (column.format?.includes("time") && text.length > 16) return text.slice(0, 16);
  return text;
}

function SchemaInput({
  column,
  value,
  required,
  onChange,
}: {
  column: ApiColumn;
  value: string;
  required?: boolean;
  onChange: (value: string) => void;
}) {
  const label = displayColumnName(column.name);
  const className = "w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#a67c00]";

  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-slate-700">
        {label}{required && <span className="ml-1 text-red-700">*</span>}
      </span>
      {column.enum?.length ? (
        <select required={required} value={value} onChange={(event) => onChange(event.target.value)} className={`${className} bg-white`}>
          <option value="">Select {label.toLocaleLowerCase()}</option>
          {column.enum.map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
      ) : column.type === "boolean" ? (
        <select required={required} value={value} onChange={(event) => onChange(event.target.value)} className={`${className} bg-white`}>
          <option value="">Select</option>
          <option value="true">Yes</option>
          <option value="false">No</option>
        </select>
      ) : /description|details|notes|feedback/i.test(column.name) ? (
        <textarea required={required} rows={3} value={value} onChange={(event) => onChange(event.target.value)} className={`${className} resize-y`} />
      ) : (
        <input
          required={required}
          type={columnInputType(column)}
          min={column.type === "integer" || column.type === "number" ? 0 : undefined}
          step={column.type === "integer" ? 1 : column.type === "number" ? "any" : undefined}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={className}
        />
      )}
    </label>
  );
}

function ProgramForm({
  table,
  fields,
  titleField,
  unmappedRequired,
  record,
  onClose,
  onSave,
}: {
  table: ApiTable;
  fields: ProgramField[];
  titleField?: ProgramField;
  unmappedRequired: ApiColumn[];
  record: Row | null;
  onClose: () => void;
  onSave: (values: Partial<Record<ProgramFieldKey, string>>) => Promise<string | null>;
}) {
  const [values, setValues] = useState<Partial<Record<ProgramFieldKey, string>>>(() =>
    mappedValues(fields, record)
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const canSave = Boolean(titleField && (record || table.primaryKey) && !unmappedRequired.length);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!titleField || !values.title?.trim()) {
      setError("A program title is required, but no compatible title value was provided.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const saveError = await onSave(values);
      if (saveError) setError(saveError);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Program could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4">
      <section role="dialog" aria-modal="true" aria-labelledby="program-form-title" className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white shadow-xl">
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-5">
          <div>
            <h2 id="program-form-title" className="text-lg font-bold text-[#101c35]">{record ? "Edit training program" : "Create training program"}</h2>
            <p className="mt-1 text-sm text-slate-500">Only fields present in the accessible trainings schema are shown.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close form" className="rounded-lg px-2 py-1 text-xl text-slate-500 hover:bg-slate-100">×</button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-5 px-6 py-6">
          {!titleField && <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">No title column was found. Add a supported title field before creating programs.</p>}
          {unmappedRequired.length > 0 && <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">Required columns need mapping before this form can save: {unmappedRequired.map((column) => column.name).join(", ")}.</p>}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {fields.map((field) => (
              <div key={field.key} className={field.key === "title" || field.key === "description" ? "sm:col-span-2" : ""}>
                <SchemaInput
                  column={field.column}
                  value={values[field.key] ?? ""}
                  required={field.key === "title" || field.column.required}
                  onChange={(value) => setValues((current) => ({ ...current, [field.key]: value }))}
                />
              </div>
            ))}
          </div>
          {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
          <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
            <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50">Cancel</button>
            <button type="submit" disabled={saving || !canSave} className="rounded-lg bg-[#101c35] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1b2d50] disabled:opacity-50">{saving ? "Saving…" : record ? "Save changes" : "Create program"}</button>
          </div>
        </form>
      </section>
    </div>
  );
}

function ProgramDetails({
  record,
  fields,
  onClose,
  onEdit,
}: {
  record: Row;
  fields: ProgramField[];
  onClose: () => void;
  onEdit: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4">
      <section role="dialog" aria-modal="true" aria-labelledby="program-detail-title" className="w-full max-w-2xl rounded-xl bg-white shadow-xl">
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#8a6800]">Training program</p>
            <h2 id="program-detail-title" className="mt-1 text-lg font-bold text-[#101c35]">
              {fields.find((field) => field.key === "title") ? valueAsText(record[fields.find((field) => field.key === "title")!.column.name]) : "Program details"}
            </h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close details" className="rounded-lg px-2 py-1 text-xl text-slate-500 hover:bg-slate-100">×</button>
        </div>
        <dl className="grid grid-cols-1 gap-x-6 gap-y-5 px-6 py-6 sm:grid-cols-2">
          {fields.map((field) => (
            <div key={field.key} className={field.key === "description" ? "sm:col-span-2" : ""}>
              <dt className="text-xs text-slate-500">{field.label}</dt>
              <dd className="mt-1 break-words text-sm font-medium text-slate-800">
                {field.key === "startDate" || field.key === "endDate" || field.key === "registrationDeadline"
                  ? formatDate(record[field.column.name])
                  : valueAsText(record[field.column.name])}
              </dd>
            </div>
          ))}
        </dl>
        <div className="flex justify-end gap-3 border-t border-slate-100 px-6 py-4">
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-700">Close</button>
          <button type="button" onClick={onEdit} className="rounded-lg bg-[#101c35] px-4 py-2 text-sm font-medium text-white">Edit</button>
        </div>
      </section>
    </div>
  );
}

function ParticipantsPanel({
  link,
  rows,
  members,
  programs,
  programTable,
  selectedProgramId,
  onProgram,
  error,
  onChange,
  onNotice,
}: {
  link: LinkedTable | null;
  rows: Row[];
  members: Row[];
  programs: Row[];
  programTable: ApiTable | null;
  selectedProgramId: string;
  onProgram: (programId: string) => void;
  error: string;
  onChange: () => void;
  onNotice: (notice: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [memberId, setMemberId] = useState("");
  const [extraValues, setExtraValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState("");

  const statusColumn = link
    ? findColumn(link.table, ["completion_status", "progress_status", "status"])
    : undefined;
  const progressColumn = link
    ? findColumn(link.table, ["progress", "progress_percent", "completion_percent"])
    : undefined;
  const attendanceColumn = link
    ? findColumn(link.table, ["attendance_status", "attendance", "attended"])
    : undefined;
  const completedColumn = link
    ? findColumn(link.table, ["completed_at", "completion_date", "completed"])
    : undefined;
  const primaryKey = link?.table.primaryKey;
  const extras = link
    ? link.table.columns.filter(
        (column) =>
          column.required &&
          !column.readOnly &&
          column.name !== primaryKey &&
          column.name !== link.trainingColumn.name &&
          column.name !== link.memberColumn.name &&
          !metadataColumnNames.has(column.name.toLowerCase()) &&
          column.name !== statusColumn?.name
      )
    : [];

  const programNameField = programTable
    ? findColumn(programTable, ["title", "name", "program_name", "training_name"])
    : undefined;
  const memberById = new Map(members.map((member) => [String(member.id), member]));
  const currentRows = rows.filter(
    (row) => String(row[link?.trainingColumn.name ?? ""] ?? "") === selectedProgramId
  );
  const normalizedSearch = search.trim().toLocaleLowerCase();
  const filteredRows = currentRows.filter((row) => {
    const member = memberById.get(String(row[link?.memberColumn.name ?? ""] ?? ""));
    return (
      !normalizedSearch ||
      String(member?.full_name ?? "").toLocaleLowerCase().includes(normalizedSearch)
    );
  });
  const enrolledMemberIds = new Set(
    currentRows.map((row) => String(row[link?.memberColumn.name ?? ""] ?? ""))
  );
  const availableMembers = members.filter((member) => !enrolledMemberIds.has(String(member.id)));

  async function addParticipant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!link || !memberId || !selectedProgramId) return;
    setBusy(true);
    setLocalError("");
    onNotice("");

    const payload: Row = {
      [link.trainingColumn.name]: selectedProgramId,
      [link.memberColumn.name]: memberId,
    };
    for (const column of extras) {
      const rawValue = extraValues[column.name]?.trim() ?? "";
      if (!rawValue) {
        setLocalError(`${displayColumnName(column.name)} is required by the enrollment schema.`);
        setBusy(false);
        return;
      }
      payload[column.name] = convertSchemaInput(rawValue, column);
    }
    if (statusColumn?.enum?.includes("enrolled")) payload[statusColumn.name] = "enrolled";

    try {
      const { error: insertError } = await supabase.from(link.table.name).insert(payload);
      if (insertError) {
        setLocalError(`Participant could not be added: ${insertError.message}`);
      } else {
        setMemberId("");
        setExtraValues({});
        onNotice("Participant enrolled in the selected program.");
        onChange();
      }
    } catch (insertError) {
      setLocalError(insertError instanceof Error ? insertError.message : "Participant could not be added.");
    } finally {
      setBusy(false);
    }
  }

  async function markCompleted(row: Row) {
    if (!link || !completedColumn && !statusColumn) return;
    const payload: Row = {};
    if (completedColumn) {
      payload[completedColumn.name] = completedColumn.type === "boolean"
        ? true
        : new Date().toISOString();
    } else if (statusColumn) {
      const completedStatus = statusColumn.enum?.find((value) => /^(complete|completed)$/i.test(value));
      if (!completedStatus && statusColumn.enum?.length) {
        setLocalError("The status column does not define a completed value.");
        return;
      }
      payload[statusColumn.name] = completedStatus ?? "completed";
    }

    setBusy(true);
    setLocalError("");
    try {
      let query = supabase.from(link.table.name).update(payload);
      if (primaryKey) query = query.eq(primaryKey, row[primaryKey]);
      else {
        query = query
          .eq(link.trainingColumn.name, row[link.trainingColumn.name])
          .eq(link.memberColumn.name, row[link.memberColumn.name]);
      }
      const { data, error: updateError } = await query
        .select(primaryKey ?? link.memberColumn.name)
        .maybeSingle();
      if (updateError) setLocalError(`Completion could not be recorded: ${updateError.message}`);
      else if (!data) setLocalError("No enrollment record was updated. Check access and retry.");
      else {
        onNotice("Participant completion recorded.");
        onChange();
      }
    } catch (updateError) {
      setLocalError(updateError instanceof Error ? updateError.message : "Completion could not be recorded.");
    } finally {
      setBusy(false);
    }
  }

  if (!link) {
    return (
      <CapabilityNotice
        title="Participant enrollment is not configured"
        message={error || "No recognized table with verified foreign keys to both trainings and members was detected. Participant management is unavailable until an enrollment relationship exists and is visible under RLS."}
      />
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-[#101c35]">Participants</h2>
        <p className="mt-1 text-sm text-slate-500">
          Enrollment relationship discovered in <code>{link.table.name}</code>.
        </p>
      </div>

      {(error || localError) && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {[error, localError].filter(Boolean).join(" ")}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.7fr)]">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h3 className="font-bold text-slate-900">Enrolled participants</h3>
              <p className="mt-1 text-sm text-slate-500">{currentRows.length} for this program</p>
            </div>
            <label>
              <span className="sr-only">Search participants</span>
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search participants" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm sm:w-56" />
            </label>
          </div>
          <label className="mb-4 block max-w-lg">
            <span className="mb-1 block text-xs font-medium text-slate-500">Program</span>
            <select value={selectedProgramId} onChange={(event) => onProgram(event.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm">
              {programs.map((program, index) => {
                const id = programTable?.primaryKey ? String(program[programTable.primaryKey] ?? "") : "";
                return <option key={id || index} value={id}>{programNameField ? valueAsText(program[programNameField.name]) : `Training ${index + 1}`}</option>;
              })}
            </select>
          </label>
          {error && currentRows.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-600">Participant records are unavailable; this is not an empty enrollment list.</p>
          ) : filteredRows.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">No participants match this program or search.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-3 py-3">Participant</th><th className="px-3 py-3">Progress</th><th className="px-3 py-3">Attendance</th><th className="px-3 py-3">Completion</th></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRows.map((row, index) => {
                    const member = memberById.get(String(row[link.memberColumn.name] ?? ""));
                    const isComplete = completionValue(row, link.table);
                    return (
                      <tr key={String((primaryKey && row[primaryKey]) ?? index)}>
                        <td className="px-3 py-3 font-medium text-slate-800">{valueAsText(member?.full_name)}</td>
                        <td className="px-3 py-3 text-slate-600">{progressColumn ? valueAsText(row[progressColumn.name]) : statusColumn ? valueAsText(row[statusColumn.name]) : "Not tracked"}</td>
                        <td className="px-3 py-3 text-slate-600">{attendanceColumn ? valueAsText(row[attendanceColumn.name]) : "Not tracked"}</td>
                        <td className="px-3 py-3">
                          {isComplete ? <span className="text-xs font-medium text-emerald-700">Complete</span> : completedColumn || statusColumn ? <button type="button" disabled={busy} onClick={() => void markCompleted(row)} className="text-xs font-medium text-[#8a6800] hover:text-[#5f4900] disabled:opacity-50">Mark complete</button> : <span className="text-xs text-slate-500">Unavailable</span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="font-bold text-slate-900">Add from members</h3>
          <p className="mt-1 text-sm text-slate-500">Select an existing personnel record. No member data is created here.</p>
          <form onSubmit={(event) => void addParticipant(event)} className="mt-4 space-y-4">
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-700">Member</span>
              <select required value={memberId} onChange={(event) => setMemberId(event.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm">
                <option value="">Choose a member</option>
                {availableMembers.map((member, index) => <option key={String(member.id ?? index)} value={String(member.id ?? "")}>{valueAsText(member.full_name)}</option>)}
              </select>
            </label>
            {extras.map((column) => (
              <SchemaInput key={column.name} column={column} required value={extraValues[column.name] ?? ""} onChange={(value) => setExtraValues((current) => ({ ...current, [column.name]: value }))} />
            ))}
            {members.length === 0 && <p className="text-xs text-amber-800">Member records are not visible to this account.</p>}
            <button type="submit" disabled={busy || !selectedProgramId || !availableMembers.length} className="w-full rounded-lg bg-[#101c35] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1b2d50] disabled:opacity-50">{busy ? "Saving…" : "Enroll participant"}</button>
          </form>
        </section>
      </div>
    </div>
  );
}

function MaterialsPanel({
  buckets,
  programs,
  programTable,
  selectedProgramId,
  onProgram,
  storageError,
}: {
  buckets: { id: string; name: string }[];
  programs: Row[];
  programTable: ApiTable | null;
  selectedProgramId: string;
  onProgram: (programId: string) => void;
  storageError: string;
}) {
  const [selectedBucket, setSelectedBucket] = useState("");
  const [objects, setObjects] = useState<{ name: string; id: string | null; updated_at?: string | null; metadata?: Record<string, unknown> | null }[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const bucketName = selectedBucket || buckets[0]?.name || "";
  const programNameField = programTable
    ? findColumn(programTable, ["title", "name", "program_name", "training_name"])
    : undefined;
  const prefix = selectedProgramId ? `academy/${selectedProgramId}` : "";

  useEffect(() => {
    let active = true;
    async function loadMaterials() {
      if (!bucketName || !prefix) {
        setObjects([]);
        return;
      }

      setLoading(true);
      setError("");
      const { data, error: listError } = await supabase.storage
        .from(bucketName)
        .list(prefix, { limit: 100, sortBy: { column: "name", order: "asc" } });
      if (!active) return;
      if (listError) {
        setError(`Learning materials could not be listed: ${listError.message}`);
        setObjects([]);
      } else {
        setObjects((data ?? []).filter((item) => item.name));
      }
      setLoading(false);
    }

    void loadMaterials();
    return () => {
      active = false;
    };
  }, [bucketName, prefix]);

  async function uploadFile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fileInput = form.elements.namedItem("academy-file");
    const file = fileInput instanceof HTMLInputElement ? fileInput.files?.[0] : undefined;
    if (!file || !bucketName || !prefix) {
      setError("Choose a program, an accessible bucket and a file.");
      return;
    }

    setBusy(true);
    setError("");
    setNotice("");
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const path = `${prefix}/${crypto.randomUUID()}-${safeName}`;
    const { error: uploadError } = await supabase.storage
      .from(bucketName)
      .upload(path, file, { upsert: false });
    if (uploadError) {
      setError(`File could not be uploaded: ${uploadError.message}`);
    } else {
      form.reset();
      const { data, error: listError } = await supabase.storage
        .from(bucketName)
        .list(prefix, { limit: 100, sortBy: { column: "name", order: "asc" } });
      if (listError) setError(`File uploaded, but the list could not be refreshed: ${listError.message}`);
      else {
        setObjects((data ?? []).filter((item) => item.name));
        setNotice("Learning material uploaded.");
      }
    }
    setBusy(false);
  }

  async function downloadFile(name: string) {
    setError("");
    const { data, error: signError } = await supabase.storage
      .from(bucketName)
      .createSignedUrl(`${prefix}/${name}`, 60);
    if (signError || !data?.signedUrl) {
      setError(`File could not be prepared for download: ${signError?.message ?? "No download URL returned."}`);
      return;
    }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  if (!buckets.length) {
    return (
      <CapabilityNotice
        title="Learning materials storage is unavailable"
        message={storageError || "No storage buckets are visible to this authenticated user. Configure a bucket and Storage RLS policies before uploading materials."}
      />
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-[#101c35]">Learning materials</h2>
        <p className="mt-1 text-sm text-slate-500">Files are stored under an Academy/program folder in the selected existing bucket.</p>
      </div>
      {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</div>}
      {notice && <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div>}
      {storageError && <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">{storageError}</div>}

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label>
            <span className="mb-2 block text-sm font-medium text-slate-700">Training program</span>
            <select value={selectedProgramId} onChange={(event) => onProgram(event.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm">
              {programs.map((program, index) => {
                const id = programTable?.primaryKey ? String(program[programTable.primaryKey] ?? "") : "";
                return <option key={id || index} value={id}>{programNameField ? valueAsText(program[programNameField.name]) : `Training ${index + 1}`}</option>;
              })}
            </select>
          </label>
          <label>
            <span className="mb-2 block text-sm font-medium text-slate-700">Storage bucket</span>
            <select value={bucketName} onChange={(event) => setSelectedBucket(event.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm">
              {buckets.map((bucket) => <option key={bucket.id} value={bucket.name}>{bucket.name}</option>)}
            </select>
          </label>
        </div>
        <form onSubmit={(event) => void uploadFile(event)} className="mt-5 flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-end">
          <label className="min-w-0 flex-1">
            <span className="mb-2 block text-sm font-medium text-slate-700">Upload material</span>
            <input name="academy-file" type="file" required className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm" />
          </label>
          <button type="submit" disabled={busy || !selectedProgramId} className="rounded-lg bg-[#101c35] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1b2d50] disabled:opacity-50">{busy ? "Uploading…" : "Upload file"}</button>
        </form>
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <h3 className="font-bold text-slate-900">Files for selected program</h3>
          <p className="mt-1 text-xs text-slate-500">Path prefix: {prefix || "Select a program"}</p>
        </div>
        {loading ? <p className="px-5 py-10 text-center text-sm text-slate-500">Loading materials…</p> : objects.length === 0 ? <p className="px-5 py-10 text-center text-sm text-slate-500">No materials found in this program folder.</p> : (
          <ul className="divide-y divide-slate-100">
            {objects.map((object) => (
              <li key={object.id ?? object.name} className="flex items-center justify-between gap-4 px-5 py-3">
                <span className="min-w-0 truncate text-sm text-slate-700">{object.name}</span>
                <button type="button" onClick={() => void downloadFile(object.name)} className="shrink-0 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">Download</button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function LinkedRecordsPanel({
  title,
  description,
  kind,
  link,
  rows,
  loadError,
  programs,
  programTable,
  members,
  selectedProgramId,
  onProgram,
  onChange,
  onNotice,
}: {
  title: string;
  description: string;
  kind: "evaluation" | "certificate";
  link: LinkedTable | null;
  rows: Row[];
  loadError: string;
  programs: Row[];
  programTable: ApiTable | null;
  members: Row[];
  selectedProgramId: string;
  onProgram: (programId: string) => void;
  onChange: () => void;
  onNotice: (notice: string) => void;
}) {
  const [memberId, setMemberId] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const relevantAliases = kind === "evaluation"
    ? ["score", "assessment_score", "evaluation_score", "rating", "notes", "feedback", "result", "status"]
    : ["certificate_number", "certificate_code", "issued_at", "issue_date", "status", "completion_status"];
  const relevantColumns = link
    ? link.table.columns.filter((column) =>
        relevantAliases.some((alias) => column.name.toLowerCase().includes(alias))
      )
    : [];
  const hiddenRequired = link
    ? link.table.columns.filter(
        (column) =>
          column.required &&
          !column.readOnly &&
          column.name !== link.table.primaryKey &&
          column.name !== link.trainingColumn.name &&
          column.name !== link.memberColumn.name &&
          !metadataColumnNames.has(column.name.toLowerCase()) &&
          !relevantColumns.some((available) => available.name === column.name)
      )
    : [];
  const programName = programTable
    ? findColumn(programTable, ["title", "name", "program_name", "training_name"])
    : undefined;
  const memberById = new Map(members.map((member) => [String(member.id), member]));
  const filteredRows = rows.filter((row) => {
    if (!link || String(row[link.trainingColumn.name] ?? "") !== selectedProgramId) return false;
    const member = memberById.get(String(row[link.memberColumn.name] ?? ""));
    return !search || String(member?.full_name ?? "").toLocaleLowerCase().includes(search.trim().toLocaleLowerCase());
  });

  async function createRecord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!link || !memberId || !selectedProgramId) return;
    if (kind === "certificate" && !window.confirm("Confirm that this certificate has been authorized for issuance and record it now?")) return;

    const payload: Row = {
      [link.trainingColumn.name]: selectedProgramId,
      [link.memberColumn.name]: memberId,
    };
    for (const column of relevantColumns) {
      const rawValue = values[column.name]?.trim() ?? "";
      if (column.required && !rawValue) {
        setError(`${displayColumnName(column.name)} is required.`);
        return;
      }
      if (rawValue) payload[column.name] = convertSchemaInput(rawValue, column);
    }
    if (hiddenRequired.length) {
      setError(`Cannot create a record because required columns are not mapped: ${hiddenRequired.map((column) => column.name).join(", ")}.`);
      return;
    }

    setBusy(true);
    setError("");
    try {
      const { error: insertError } = await supabase.from(link.table.name).insert(payload);
      if (insertError) setError(`${title} record could not be saved: ${insertError.message}`);
      else {
        setValues({});
        setMemberId("");
        onNotice(kind === "certificate" ? "Certificate issuance recorded." : "Evaluation record saved.");
        onChange();
      }
    } catch (insertError) {
      setError(insertError instanceof Error ? insertError.message : `${title} record could not be saved.`);
    } finally {
      setBusy(false);
    }
  }

  if (!link) {
    return (
      <CapabilityNotice
        title={`${title} schema is not configured`}
        message={loadError || `No recognized resource related to both trainings and members with ${kind === "evaluation" ? "assessment score" : "certificate issuance"} fields was detected. No records are fabricated.`}
      />
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-[#101c35]">{title}</h2>
        <p className="mt-1 text-sm text-slate-500">{description} Detected resource: <code>{link.table.name}</code>.</p>
      </div>
      {(loadError || error) && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{[loadError, error].filter(Boolean).join(" ")}</div>}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(300px,0.7fr)]">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div><h3 className="font-bold text-slate-900">Records</h3><p className="mt-1 text-sm text-slate-500">{filteredRows.length} matching records</p></div>
            <label><span className="sr-only">Search records</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search participant" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm sm:w-56" /></label>
          </div>
          <label className="mb-4 block max-w-lg">
            <span className="mb-1 block text-xs font-medium text-slate-500">Program</span>
            <select value={selectedProgramId} onChange={(event) => onProgram(event.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm">
              {programs.map((program, index) => {
                const id = programTable?.primaryKey ? String(program[programTable.primaryKey] ?? "") : "";
                return <option key={id || index} value={id}>{programName ? valueAsText(program[programName.name]) : `Training ${index + 1}`}</option>;
              })}
            </select>
          </label>
          {loadError && rows.length === 0 ? <p className="py-10 text-center text-sm text-slate-600">Records are unavailable; this is not an empty list.</p> : filteredRows.length === 0 ? <p className="py-10 text-center text-sm text-slate-500">No records for the selected program.</p> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-3 py-3">Participant</th>{relevantColumns.slice(0, 4).map((column) => <th key={column.name} className="px-3 py-3">{displayColumnName(column.name)}</th>)}</tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRows.map((row, index) => (
                    <tr key={String((link.table.primaryKey && row[link.table.primaryKey]) ?? index)}>
                      <td className="px-3 py-3 font-medium text-slate-800">{valueAsText(memberById.get(String(row[link.memberColumn.name]))?.full_name)}</td>
                      {relevantColumns.slice(0, 4).map((column) => <td key={column.name} className="px-3 py-3 text-slate-600">{valueAsText(row[column.name])}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="font-bold text-slate-900">{kind === "certificate" ? "Record certificate issuance" : "Record evaluation"}</h3>
          <p className="mt-1 text-sm text-slate-500">Saved to the discovered related table; RLS controls access.</p>
          {hiddenRequired.length > 0 && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-950">Required columns need UI mapping: {hiddenRequired.map((column) => column.name).join(", ")}.</p>}
          <form onSubmit={(event) => void createRecord(event)} className="mt-4 space-y-4">
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-700">Member</span>
              <select required value={memberId} onChange={(event) => setMemberId(event.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm">
                <option value="">Choose a member</option>
                {members.map((member, index) => <option key={String(member.id ?? index)} value={String(member.id ?? "")}>{valueAsText(member.full_name)}</option>)}
              </select>
            </label>
            {relevantColumns.map((column) => (
              <SchemaInput key={column.name} column={column} value={values[column.name] ?? ""} required={column.required} onChange={(value) => setValues((current) => ({ ...current, [column.name]: value }))} />
            ))}
            <button type="submit" disabled={busy || !selectedProgramId || hiddenRequired.length > 0} className="w-full rounded-lg bg-[#101c35] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1b2d50] disabled:opacity-50">{busy ? "Saving…" : kind === "certificate" ? "Record issuance" : "Save evaluation"}</button>
          </form>
        </section>
      </div>
    </div>
  );
}

function AnalyticsPanel({
  programs,
  programTotal,
  enrollmentCount,
  completedParticipants,
  statusCounts,
  statusAvailable,
  programError,
  enrollmentError,
}: {
  programs: Row[];
  programTotal: number;
  enrollmentCount: number | null;
  completedParticipants: number | null;
  statusCounts: Map<string, number>;
  statusAvailable: boolean;
  programError: string;
  enrollmentError: string;
}) {
  const completionRate =
    enrollmentCount && completedParticipants !== null
      ? `${Math.round((completedParticipants / enrollmentCount) * 100)}%`
      : "—";

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-[#101c35]">Academy analytics</h2>
        <p className="mt-1 text-sm text-slate-500">Metrics are calculated from rows visible to the authenticated session.</p>
      </div>
      {(programError || enrollmentError) && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{[programError, enrollmentError].filter(Boolean).join(" ")}</div>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Programs" value={programError ? "—" : programTotal.toLocaleString("id-ID")} />
        <Metric label="Participation records" value={enrollmentCount === null ? "—" : enrollmentCount.toLocaleString("id-ID")} />
        <Metric label="Completed participants" value={completedParticipants === null ? "—" : completedParticipants.toLocaleString("id-ID")} />
        <Metric label="Completion rate" value={completionRate} />
      </div>
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
        <h3 className="font-bold text-slate-900">Program status distribution</h3>
        {!statusAvailable ? (
          <p className="mt-3 text-sm text-slate-500">No program status field is available in the discovered schema.</p>
        ) : statusCounts.size === 0 ? (
          <p className="mt-3 text-sm text-slate-500">No program status values to analyze.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {Array.from(statusCounts.entries()).map(([status, count]) => (
              <div key={status} className="grid grid-cols-[minmax(100px,160px)_1fr_48px] items-center gap-3">
                <span className="truncate text-sm text-slate-600">{status}</span>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-[#f4c542]" style={{ width: `${programs.length ? Math.max(4, (count / programs.length) * 100) : 0}%` }} /></div>
                <span className="text-right text-sm font-semibold text-[#101c35]">{count}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function CapabilityNotice({ title, message }: { title: string; message: string }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="max-w-3xl">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#8a6800]">Schema capability</p>
        <h2 className="text-xl font-bold text-[#101c35]">{title}</h2>
        <p className="mt-3 text-sm leading-6 text-slate-600">{message}</p>
      </div>
    </section>
  );
}

function convertSchemaInput(value: string, column: ApiColumn): unknown {
  if (value === "") return null;
  if (column.type === "integer") return Number.parseInt(value, 10);
  if (column.type === "number") return Number(value);
  if (column.type === "boolean") return value === "true";
  if (column.format?.includes("time") && value.length === 16) return new Date(value).toISOString();
  return value;
}