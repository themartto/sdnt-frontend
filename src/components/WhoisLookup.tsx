import { isObject } from "@/lib/api"
import { useLookup } from "@/lib/use-lookup"

interface ApiResponse {
  domain: string
  server: string
  raw: string
}

function extractField(raw: string, field: string): string {
  const m = raw.match(new RegExp(`^${field}:[ \\t]*([^\\r\\n]+)$`, "mi"))
  return m?.[1]?.trim() ?? ""
}

function extractAll(raw: string, field: string): string[] {
  const matches = [
    ...raw.matchAll(new RegExp(`^${field}:[ \\t]*([^\\r\\n]+)$`, "gmi")),
  ]
  return [...new Set(matches.map((m) => m[1].trim()).filter(Boolean))]
}

const HIGHLIGHT_FIELDS = [
  "Domain Name",
  "Registrar",
  "Creation Date",
  "Updated Date",
  "Registry Expiry Date",
  "Name Server",
  "DNSSEC",
]

function highlightRaw(raw: string): React.ReactNode[] {
  return raw.split("\n").map((line, i) => {
    const isKey = HIGHLIGHT_FIELDS.some((f) =>
      line.toLowerCase().startsWith(f.toLowerCase() + ":")
    )
    if (isKey) {
      const colon = line.indexOf(":")
      return (
        <span key={i} className="block">
          <span className="text-primary/80">{line.slice(0, colon + 1)}</span>
          <span className="text-foreground/90">{line.slice(colon + 1)}</span>
          {"\n"}
        </span>
      )
    }
    return (
      <span key={i} className="block text-muted-foreground">
        {line}
        {"\n"}
      </span>
    )
  })
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-border bg-card p-4">
      <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
        {label}
      </span>
      <div className="text-sm font-medium wrap-anywhere text-foreground">
        {value}
      </div>
    </div>
  )
}

interface WhoisLookupProps {
  domain: string
}

function isWhoisResponse(value: unknown): value is ApiResponse {
  return (
    isObject(value) &&
    typeof value.domain === "string" &&
    typeof value.server === "string" &&
    typeof value.raw === "string"
  )
}

export function WhoisLookup({ domain }: WhoisLookupProps) {
  const state = useLookup(
    domain ? `/whois?${new URLSearchParams({ domain })}` : null,
    isWhoisResponse
  )

  if (state.status === "loading")
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Looking up WHOIS data…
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
  const raw = data.raw
  const registrar = extractField(raw, "Registrar")
  const createdOn =
    extractField(raw, "Creation Date") || extractField(raw, "created")
  const expiresOn = extractField(raw, "Registry Expiry Date")
  const updatedOn =
    extractField(raw, "Updated Date") || extractField(raw, "changed")
  const nameServers = extractAll(raw, "Name Server")
  const dnssec = extractField(raw, "DNSSEC")

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1 wrap-anywhere">
        <h2 className="text-base font-semibold text-foreground">WHOIS for</h2>
        <span className="font-mono font-bold text-primary">{data.domain}</span>
        <span className="text-xs text-muted-foreground">via {data.server}</span>
      </div>

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field
          label="Domain"
          value={<span className="font-mono">{data.domain}</span>}
        />
        {registrar && <Field label="Registrar" value={registrar} />}
        {createdOn && <Field label="Created On" value={createdOn} />}
        {expiresOn && <Field label="Expires On" value={expiresOn} />}
        {updatedOn && <Field label="Updated On" value={updatedOn} />}
        {dnssec && <Field label="DNSSEC" value={dnssec} />}
        {nameServers.length > 0 && (
          <div className="sm:col-span-2">
            <Field
              label="Name Servers"
              value={
                <div className="mt-0.5 flex flex-wrap gap-2">
                  {nameServers.map((ns) => (
                    <span
                      key={ns}
                      className="rounded bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground"
                    >
                      {ns}
                    </span>
                  ))}
                </div>
              }
            />
          </div>
        )}
      </div>

      <div className="rounded-xl border border-border bg-card p-4">
        <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Raw WHOIS
        </span>
        <pre className="mt-2 overflow-x-auto font-mono text-xs leading-relaxed wrap-anywhere whitespace-pre-wrap">
          {highlightRaw(raw)}
        </pre>
      </div>
    </div>
  )
}
