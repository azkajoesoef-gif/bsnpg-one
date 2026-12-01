export type ApiColumn = {
  name: string;
  type: string;
  format?: string;
  description?: string;
  enum?: string[];
  required: boolean;
  readOnly: boolean;
  references?: {
    table: string;
    column: string;
  };
};

export type ApiTable = {
  name: string;
  columns: ApiColumn[];
  primaryKey: string | null;
};

export type SchemaIssueKind =
  | "authentication"
  | "permission"
  | "network"
  | "missing-table"
  | "missing-column"
  | "missing-relationship"
  | "other";

export type SchemaIssue = {
  kind: SchemaIssueKind;
  code: string;
  message: string;
};

export type SchemaErrorInput = {
  code?: unknown;
  message?: unknown;
  status?: unknown;
  name?: unknown;
  details?: unknown;
  hint?: unknown;
};

export function normalizeSchemaError(error: unknown): SchemaErrorInput & {
  message: string;
} {
  if (error instanceof Error) {
    return { name: error.name, message: error.message };
  }
  if (typeof error === "string") return { message: error };
  if (error && typeof error === "object") {
    const candidate = error as SchemaErrorInput;
    return {
      code: candidate.code,
      status: candidate.status,
      name: candidate.name,
      message:
        typeof candidate.message === "string"
          ? candidate.message
          : "Supabase request failed without an error message.",
      details: candidate.details,
      hint: candidate.hint,
    };
  }
  return { message: "Supabase request failed without an error message." };
}

export function classifySchemaError(input: unknown): SchemaIssue {
  const error = normalizeSchemaError(input);
  const code = typeof error.code === "string" && error.code ? error.code : "unknown";
  const message = error.message;
  const normalizedMessage = message.toLowerCase();
  const status = typeof error.status === "number" ? error.status : undefined;
  const name = typeof error.name === "string" ? error.name : "";

  if (
    ["28P01", "28000", "PGRST301"].includes(code) ||
    status === 401 ||
    /invalid jwt|jwt expired|invalid api key|unauthorized|authentication required/.test(normalizedMessage)
  ) {
    return { kind: "authentication", code, message };
  }
  if (
    code === "42501" ||
    status === 403 ||
    /permission denied|insufficient privilege|not allowed by row-level security/.test(normalizedMessage)
  ) {
    return { kind: "permission", code, message };
  }
  if (
    ["42P01", "PGRST205"].includes(code) ||
    /relation .* does not exist|could not find the table|table .* not found/.test(normalizedMessage)
  ) {
    return { kind: "missing-table", code, message };
  }
  if (
    ["42703", "PGRST204"].includes(code) ||
    /column .* does not exist|could not find the column/.test(normalizedMessage)
  ) {
    return { kind: "missing-column", code, message };
  }
  if (
    ["PGRST200", "PGRST201"].includes(code) ||
    /could not find a relationship|relationship .* not found|foreign key relationship/.test(normalizedMessage)
  ) {
    return { kind: "missing-relationship", code, message };
  }
  if (
    status === 0 ||
    code === "FETCH_ERROR" ||
    name === "TypeError" ||
    name === "AbortError" ||
    /failed to fetch|network error|fetch failed|connection refused|request timed out/.test(normalizedMessage)
  ) {
    return { kind: "network", code, message };
  }

  return { kind: "other", code, message };
}

export function findColumn(table: ApiTable | undefined, names: string[]) {
  if (!table) return undefined;
  const wanted = new Set(names.map((name) => name.toLocaleLowerCase()));
  return table.columns.find((column) => wanted.has(column.name.toLocaleLowerCase()));
}

export function findRelatedTable(
  tables: ApiTable[],
  requiredReferences: string[],
  excludedNames: string[] = []
) {
  const excluded = new Set(excludedNames.map((name) => name.toLocaleLowerCase()));

  return tables.find((table) => {
    if (excluded.has(table.name.toLocaleLowerCase())) return false;
    const references = new Set(
      table.columns.map((column) => column.references?.table.toLocaleLowerCase())
    );
    return requiredReferences.every((name) => references.has(name.toLocaleLowerCase()));
  });
}

export function displayColumnName(name: string) {
  return name
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toLocaleUpperCase());
}