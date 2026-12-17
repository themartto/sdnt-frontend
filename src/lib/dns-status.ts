export type ServerStatus = "ok" | "warning" | "pending" | "error" | "empty"

export const DNS_STATUS_LABELS: Record<ServerStatus, string> = {
  ok: "Matches the majority",
  warning: "No majority match",
  pending: "No lookup result yet",
  error: "Resolver error",
  empty: "No records",
}
