import { useState } from "react"
import { isObject } from "@/lib/api"
import { useLookup } from "@/lib/use-lookup"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"
import { DnsChecker } from "@/components/DnsChecker"
import { WhoisLookup } from "@/components/WhoisLookup"
import { SslChecker } from "@/components/SslChecker"
import { ThemeToggle } from "@/components/ThemeToggle"

type Tab = "dns" | "whois" | "ssl"

const TABS: { id: Tab; label: string }[] = [
  { id: "dns", label: "DNS RECORDS" },
  { id: "whois", label: "WHOIS LOOKUP" },
  { id: "ssl", label: "SSL CHECKER" },
]

const RECORD_TYPES = [
  "A",
  "AAAA",
  "MX",
  "NS",
  "TXT",
  "CNAME",
  "SOA",
  "PTR",
  "SRV",
  "CAA",
]

function isIpResponse(value: unknown): value is { ip: string } {
  return isObject(value) && typeof value.ip === "string" && value.ip.length > 0
}

export default function App() {
  const [tab, setTab] = useState<Tab>("dns")
  const [domain, setDomain] = useState("")
  const [search, setSearch] = useState({ domain: "", id: 0 })
  const [recordType, setRecordType] = useState("A")
  const visitorIp = useLookup("/ip", isIpResponse)

  return (
    <div className="min-h-screen bg-background">
      <header
        className="relative overflow-visible pb-20"
        style={{
          background:
            "linear-gradient(135deg, oklch(0.35 0.10 165.6) 0%, oklch(0.508 0.118 165.6) 50%, oklch(0.40 0.12 165.6) 100%)",
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden select-none"
        >
          <div className="absolute -top-16 -right-16 size-64 rounded-full border border-white/10" />
          <div className="absolute -top-8 -right-8 size-48 rounded-full border border-white/[0.08]" />
          <div className="absolute top-4 right-32 size-32 rounded-full border border-white/15" />
          <div className="absolute top-8 -left-20 size-56 rounded-full border border-white/[0.08]" />
          <svg
            className="absolute top-6 left-8 opacity-20"
            width="120"
            height="80"
          >
            {Array.from({ length: 6 }, (_, row) =>
              Array.from({ length: 10 }, (_, col) => (
                <circle
                  key={`${row}-${col}`}
                  cx={col * 12}
                  cy={row * 12}
                  r="1.5"
                  fill="white"
                />
              ))
            )}
          </svg>
          <svg
            className="absolute top-0 right-48 opacity-15"
            width="200"
            height="200"
          >
            <line
              x1="0"
              y1="0"
              x2="200"
              y2="200"
              stroke="oklch(0.75 0.10 165.6)"
              strokeWidth="1"
            />
          </svg>
        </div>

        {/* Title */}
        <div className="relative z-10 px-14 pt-12 text-center sm:pt-10">
          <h1 className="text-2xl font-bold tracking-tight text-white drop-shadow-sm sm:text-3xl">
            Simple Domain Name Tools
          </h1>
          <div className="absolute top-4 right-4">
            <ThemeToggle />
          </div>
        </div>
      </header>

      <div className="relative z-10 mx-auto -mt-[calc(2.75rem+1px)] w-full max-w-2xl px-4">
        <div className="rounded-2xl border border-white/20 shadow-2xl">
          {/* Tab switcher — frosted glass over the green header */}
          <div
            role="group"
            aria-label="Lookup tool"
            className="flex h-11 rounded-t-2xl bg-white/10 backdrop-blur-md"
          >
            {TABS.map((t, i) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={tab === t.id}
                onClick={() => setTab(t.id)}
                className={cn(
                  "flex-1 text-xs font-bold tracking-wide transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white sm:tracking-widest",
                  i === 0 && "rounded-tl-2xl",
                  i === TABS.length - 1 && "rounded-tr-2xl",
                  tab === t.id
                    ? "bg-black/15 text-white"
                    : "text-white/85 hover:text-white"
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="border-t border-white/20" />

          <form
            className="flex items-center gap-2 rounded-b-2xl bg-card px-4 py-3"
            onSubmit={(event) => {
              event.preventDefault()
              const target = domain.trim()
              if (target)
                setSearch(({ id }) => ({ domain: target, id: id + 1 }))
            }}
          >
            <input
              type="text"
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              aria-label={
                tab === "dns" && recordType === "PTR"
                  ? "Domain or IP address"
                  : "Domain name"
              }
              placeholder={
                tab === "dns" && recordType === "PTR"
                  ? "Domain or IP address"
                  : "example.com"
              }
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              className="min-w-0 flex-1 rounded bg-transparent py-1 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-primary sm:text-sm"
            />
            {tab === "dns" && (
              <Select value={recordType} onValueChange={setRecordType}>
                <SelectTrigger
                  aria-label="DNS record type"
                  size="sm"
                  className="min-w-[72px]"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {RECORD_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <Button type="submit" size="sm" disabled={!domain.trim()}>
              Search
            </Button>
          </form>
        </div>
      </div>

      {visitorIp.status === "ok" && (
        <div className="mt-6 text-center text-sm">
          Your IP:{" "}
          <span className="font-medium text-foreground">
            {visitorIp.data.ip}
          </span>
        </div>
      )}

      <main className="mx-auto max-w-[1400px] px-4 pt-8 pb-10 sm:px-6 sm:pt-10">
        {tab === "dns" && (
          <DnsChecker
            key={`${search.id}:${recordType}`}
            domain={search.domain}
            recordType={recordType}
          />
        )}
        {tab === "whois" && (
          <WhoisLookup key={search.id} domain={search.domain} />
        )}
        {tab === "ssl" && <SslChecker key={search.id} domain={search.domain} />}
      </main>
    </div>
  )
}
