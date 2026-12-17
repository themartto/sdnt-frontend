import { useState } from "react"
import { isObject, isStringArray } from "@/lib/api"
import { useLookup } from "@/lib/use-lookup"
import { ShieldCheck, ShieldX } from "lucide-react"

interface ApiResponse {
  subject: string
  issuer: string
  not_before: string
  not_after: string
  sans: string[]
  serial: string
  is_expired: boolean
}

function parseCN(dn: string): string {
  const m = dn.match(/CN=([^,]+)/)
  return m?.[1] ?? dn
}

const DAY_MS = 86_400_000

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
]

function parseCertificateDate(value: string): number {
  // The API also returns OpenSSL dates, which are outside JavaScript's standard date format.
  const parts =
    /^([A-Z][a-z]{2}) +([0-9]{1,2}) (\d{2}:\d{2}:\d{2}) (\d{4}) ([+-]\d{2}:\d{2}|GMT)$/.exec(
      value
    )
  if (!parts) return Date.parse(value)
  const [, month, day, time, year, zone] = parts
  const monthNumber = String(MONTHS.indexOf(month) + 1).padStart(2, "0")
  return Date.parse(
    `${year}-${monthNumber}-${day.padStart(2, "0")}T${time}${zone === "GMT" ? "Z" : zone}`
  )
}

function isSslResponse(value: unknown): value is ApiResponse {
  return (
    isObject(value) &&
    typeof value.subject === "string" &&
    typeof value.issuer === "string" &&
    typeof value.not_before === "string" &&
    Number.isFinite(parseCertificateDate(value.not_before)) &&
    typeof value.not_after === "string" &&
    Number.isFinite(parseCertificateDate(value.not_after)) &&
    typeof value.serial === "string" &&
    typeof value.is_expired === "boolean" &&
    isStringArray(value.sans)
  )
}

function getSeverity(
  days: number,
  expired: boolean
): "destructive" | "yellow" | "green" {
  if (expired || days <= 14) return "destructive"
  if (days <= 30) return "yellow"
  return "green"
}

function expiryColor(days: number, expired: boolean): string {
  const s = getSeverity(days, expired)
  return s === "destructive"
    ? "text-destructive"
    : s === "yellow"
      ? "text-yellow-500"
      : "text-green-500"
}

function barColor(days: number, expired: boolean): string {
  const s = getSeverity(days, expired)
  return s === "destructive"
    ? "bg-destructive"
    : s === "yellow"
      ? "bg-yellow-500"
      : "bg-green-500"
}

interface SslCheckerProps {
  domain: string
}

export function SslChecker({ domain }: SslCheckerProps) {
  const [now] = useState(Date.now)
  const state = useLookup(
    domain ? `/ssl?${new URLSearchParams({ domain })}` : null,
    isSslResponse
  )

  if (state.status === "loading")
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Fetching SSL certificate…
      </p>
    )
  if (state.status === "error")
    return (
      <p role="alert" className="text-sm text-destructive">
        {state.message}
      </p>
    )
  if (state.status === "idle")
    return (
      <p className="text-sm text-muted-foreground">
        Enter a domain and click Search.
      </p>
    )

  const { data } = state
  const validFrom = parseCertificateDate(data.not_before)
  const validUntil = parseCertificateDate(data.not_after)
  const remaining = validUntil - now
  const expired = data.is_expired || remaining <= 0
  const notYetValid = !expired && now < validFrom
  const validNow = !expired && !notYetValid
  const days = expired
    ? Math.floor(Math.abs(remaining) / DAY_MS)
    : Math.ceil(remaining / DAY_MS)
  const displayedDays = notYetValid
    ? Math.ceil((validFrom - now) / DAY_MS)
    : days
  const dayLabel = displayedDays === 1 ? "day" : "days"
  const totalTime = Math.max(validUntil - validFrom, 1)
  const pct = validNow
    ? Math.min(100, Math.round((remaining / totalTime) * 100))
    : 0

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <div
        className={[
          "flex items-center gap-3 rounded-2xl border p-4",
          validNow
            ? "border-green-500/30 bg-green-500/10"
            : "border-destructive/30 bg-destructive/10",
        ].join(" ")}
      >
        {validNow ? (
          <ShieldCheck className="size-8 shrink-0 text-green-500" />
        ) : (
          <ShieldX className="size-8 shrink-0 text-destructive" />
        )}
        <div>
          <h2
            className={`text-lg font-bold ${validNow ? "text-primary dark:text-green-400" : "text-destructive"}`}
          >
            {expired
              ? "Certificate expired"
              : notYetValid
                ? "Certificate not yet valid"
                : "Certificate within validity period"}
          </h2>
          <p className="mt-0.5 text-sm break-all text-muted-foreground">
            {domain}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-4">
          <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Subject
          </span>
          <p className="mt-1 font-mono text-sm font-medium wrap-anywhere text-foreground">
            {parseCN(data.subject)}
          </p>
          <p className="mt-0.5 text-xs wrap-anywhere text-muted-foreground">
            {data.subject}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Issuer
          </span>
          <p className="mt-1 text-sm font-medium wrap-anywhere text-foreground">
            {parseCN(data.issuer)}
          </p>
          <p className="mt-0.5 text-xs wrap-anywhere text-muted-foreground">
            {data.issuer}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Valid From
          </span>
          <p className="mt-1 text-sm font-medium text-foreground">
            {data.not_before}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Valid Until
          </span>
          <p className="mt-1 text-sm font-medium text-foreground">
            {data.not_after}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 sm:col-span-2">
          <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {expired
              ? "Expired"
              : notYetValid
                ? "Time Until Valid"
                : "Days Remaining"}
          </span>
          <div className="mt-2 flex items-center gap-3">
            <div
              aria-hidden="true"
              className="h-2 flex-1 overflow-hidden rounded-full bg-muted"
            >
              <div
                className={`h-full rounded-full transition-all ${barColor(days, !validNow)}`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <span
              className={`text-sm font-bold tabular-nums ${expiryColor(days, !validNow)}`}
            >
              {expired && days === 0
                ? "Less than a day ago"
                : `${displayedDays} ${dayLabel}${expired ? " ago" : ""}`}
            </span>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 sm:col-span-2">
          <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Subject Alternative Names
          </span>
          <div className="mt-2 flex flex-wrap gap-2">
            {data.sans.length === 0 && (
              <span className="text-sm text-muted-foreground">None listed</span>
            )}
            {[...new Set(data.sans)].map((san) => (
              <span
                key={san}
                className="max-w-full rounded bg-muted px-2 py-1 font-mono text-xs break-all text-muted-foreground"
              >
                {san}
              </span>
            ))}
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 sm:col-span-2">
          <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Serial Number
          </span>
          <p className="mt-1 font-mono text-xs break-all text-foreground/80">
            {data.serial}
          </p>
        </div>
      </div>
    </div>
  )
}
