import { isObject, isStringArray } from "@/lib/api"
import { useLookup } from "@/lib/use-lookup"
import { DNS_STATUS_LABELS, type ServerStatus } from "@/lib/dns-status"
import { WorldMap, type DnsServer } from "./WorldMap"
import {
  CheckCircle2,
  XCircle,
  AlertCircle,
  Cloud,
  MinusCircle,
} from "lucide-react"

const LOCATION_META: Record<
  string,
  { flag: string; city: string; country: string; x: number; y: number }
> = {
  "New York, US": { flag: "🇺🇸", city: "New York", country: "US", x: 28, y: 40 },
  "Los Angeles, US": {
    flag: "🇺🇸",
    city: "Los Angeles",
    country: "US",
    x: 15,
    y: 42,
  },
  "Toronto, CA": { flag: "🇨🇦", city: "Toronto", country: "CA", x: 26, y: 38 },
  "Sydney, AU": { flag: "🇦🇺", city: "Sydney", country: "AU", x: 90, y: 84 },
  "London, UK": { flag: "🇬🇧", city: "London", country: "UK", x: 48, y: 32 },
  "Frankfurt, DE": {
    flag: "🇩🇪",
    city: "Frankfurt",
    country: "DE",
    x: 50,
    y: 34,
  },
  "Nairobi, KE": { flag: "🇰🇪", city: "Nairobi", country: "KE", x: 60, y: 62 },
  "Moscow, RU": { flag: "🇷🇺", city: "Moscow", country: "RU", x: 60, y: 30 },
  "Cape Town, ZA": {
    flag: "🇿🇦",
    city: "Cape Town",
    country: "ZA",
    x: 54,
    y: 82,
  },
  "Beijing, CN": { flag: "🇨🇳", city: "Beijing", country: "CN", x: 80, y: 40 },
  "Tokyo, JP": { flag: "🇯🇵", city: "Tokyo", country: "JP", x: 86, y: 44 },
  "São Paulo, BR": {
    flag: "🇧🇷",
    city: "São Paulo",
    country: "BR",
    x: 36,
    y: 78,
  },
}

interface ApiResult {
  location: string
  server_ip: string
  records: string[]
  error?: string | null
}

function isDnsResponse(value: unknown): value is ApiResult[] {
  return (
    Array.isArray(value) &&
    value.every(
      (row) =>
        isObject(row) &&
        typeof row.location === "string" &&
        typeof row.server_ip === "string" &&
        isStringArray(row.records) &&
        (row.error == null || typeof row.error === "string")
    )
  )
}

function recordSet(records: string[]): string {
  return JSON.stringify([...new Set(records)].sort())
}

function findConsensus(results: ApiResult[]): string | undefined {
  const counts = new Map<string, number>()
  let answerCount = 0

  for (const result of results) {
    if (result.records.length === 0 || result.error) continue
    const key = recordSet(result.records)
    counts.set(key, (counts.get(key) ?? 0) + 1)
    answerCount++
  }

  return [...counts].find(([, count]) => count > answerCount / 2)?.[0]
}

function toServerStatus(
  result: ApiResult,
  consensus: string | undefined
): ServerStatus {
  if (result.error?.startsWith("no record found for Query")) return "empty"
  if (result.error) return "error"
  if (result.records.length === 0) return "empty"
  return recordSet(result.records) === consensus ? "ok" : "warning"
}

function StatusIcon({ status }: { status: ServerStatus }) {
  if (status === "ok")
    return <CheckCircle2 aria-hidden="true" className="size-4 text-green-500" />
  if (status === "error")
    return <XCircle aria-hidden="true" className="size-4 text-destructive" />
  if (status === "warning")
    return <AlertCircle aria-hidden="true" className="size-4 text-yellow-500" />
  if (status === "empty") {
    return (
      <MinusCircle
        aria-hidden="true"
        className="size-4 text-muted-foreground"
      />
    )
  }
  return <Cloud aria-hidden="true" className="size-4 text-muted-foreground" />
}

const PLACEHOLDER_SERVERS: DnsServer[] = Object.values(LOCATION_META).map(
  (meta, i) => ({
    id: i + 1,
    flag: meta.flag,
    city: meta.city,
    country: meta.country,
    ip: "—",
    records: [],
    status: "pending",
    x: meta.x,
    y: meta.y,
  })
)

function reverseDnsName(domain: string): string {
  const octets = domain.split(".")
  if (
    octets.length === 4 &&
    octets.every((octet) => /^\d{1,3}$/.test(octet) && Number(octet) <= 255)
  ) {
    return `${octets.map(Number).reverse().join(".")}.in-addr.arpa`
  }

  const address =
    domain.startsWith("[") && domain.endsWith("]")
      ? domain.slice(1, -1)
      : domain
  if (!address.includes(":") || !/^[0-9a-f:.]+$/i.test(address)) return domain

  try {
    const hostname = new URL(`http://[${address}]/`).hostname.slice(1, -1)
    const [prefix, suffix] = hostname.split("::")
    const first = prefix ? prefix.split(":") : []
    const last = suffix ? suffix.split(":") : []
    const zeros = Array<string>(8 - first.length - last.length).fill("0")
    const nibbles = [...first, ...zeros, ...last]
      .map((group) => group.padStart(4, "0"))
      .join("")
    return `${[...nibbles].reverse().join(".")}.ip6.arpa`
  } catch {
    return domain
  }
}

interface DnsCheckerProps {
  domain: string
  recordType: string
}

export function DnsChecker({ domain, recordType }: DnsCheckerProps) {
  const query = recordType === "PTR" ? reverseDnsName(domain) : domain
  const params = new URLSearchParams({ domain: query, type: recordType })
  const state = useLookup(domain ? `/dns?${params}` : null, isDnsResponse)
  const results = state.status === "ok" ? state.data : []
  const consensus = findConsensus(results)

  const liveServers: DnsServer[] = results.map((r, i) => {
    const meta = Object.hasOwn(LOCATION_META, r.location)
      ? LOCATION_META[r.location]
      : undefined
    const status = toServerStatus(r, consensus)
    return {
      id: i + 1,
      flag: meta?.flag ?? "🌐",
      city: meta?.city ?? r.location,
      country: meta?.country ?? "",
      ip: r.server_ip,
      records:
        status === "empty" ? ["No records"] : r.error ? [r.error] : r.records,
      status,
      x: meta?.x,
      y: meta?.y,
    }
  })

  const servers = state.status === "ok" ? liveServers : PLACEHOLDER_SERVERS

  return (
    <section aria-label="DNS results">
      {domain && (
        <h2 className="mb-3 text-sm font-semibold break-all">
          {recordType} records for {domain}
        </h2>
      )}
      {state.status === "loading" && (
        <p role="status" className="mb-3 text-sm text-muted-foreground">
          Looking up DNS records…
        </p>
      )}
      {state.status === "error" && (
        <p role="alert" className="mb-3 text-sm text-destructive">
          {state.message}
        </p>
      )}
      {state.status === "ok" && servers.length === 0 && (
        <p role="status" className="text-sm text-muted-foreground">
          The lookup returned no resolver results.
        </p>
      )}

      <div className="flex flex-col items-start gap-6 lg:flex-row">
        <div className="w-full min-w-0 lg:w-[42%] lg:shrink-0">
          {servers.length > 0 && (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="pb-3 pl-1 text-left font-semibold text-foreground">
                    Location
                  </th>
                  <th className="pb-3 text-left font-semibold text-foreground">
                    Result
                  </th>
                  <th className="pr-1 pb-3 text-right font-semibold text-foreground">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {servers.map((s) => (
                  <tr
                    key={s.id}
                    className="border-b border-border/60 last:border-0"
                  >
                    <td className="py-2.5 pr-2 pl-1">
                      <div className="flex items-center gap-2">
                        <span
                          aria-hidden="true"
                          className="text-base leading-none"
                        >
                          {s.flag}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {s.city}
                          {s.country ? `, ${s.country}` : ""}
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5">
                      <div className="flex flex-col gap-0.5">
                        {(s.records.length > 0 ? s.records : ["—"]).map(
                          (rec, i) => (
                            <span
                              key={`${i}-${rec}`}
                              className="font-mono text-xs break-all text-foreground/80"
                            >
                              {rec}
                            </span>
                          )
                        )}
                      </div>
                    </td>
                    <td
                      className="py-2.5 pr-1 pl-2 text-right"
                      title={DNS_STATUS_LABELS[s.status]}
                    >
                      <div className="flex justify-end">
                        <span className="sr-only">
                          {DNS_STATUS_LABELS[s.status]}
                        </span>
                        <StatusIcon status={s.status} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="w-full min-w-0 lg:flex-1">
          <WorldMap servers={servers} />
        </div>
      </div>
    </section>
  )
}
