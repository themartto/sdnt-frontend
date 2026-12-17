import { useState } from "react"
import worldMap from "@/assets/world-map.png"
import { DNS_STATUS_LABELS, type ServerStatus } from "@/lib/dns-status"

export interface DnsServer {
  id: number
  flag: string
  city: string
  country: string
  ip: string
  records: string[]
  status: ServerStatus
  x?: number
  y?: number
}

interface WorldMapProps {
  servers: DnsServer[]
}

const PIN_COLORS: Record<ServerStatus, string> = {
  ok: "var(--primary)",
  warning: "oklch(0.75 0.15 85)",
  error: "var(--destructive)",
  empty: "var(--muted-foreground)",
  pending: "var(--muted-foreground)",
}

export function WorldMap({ servers }: WorldMapProps) {
  const [hoveredId, setHoveredId] = useState<number | null>(null)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const tooltip = servers.find(({ id }) => id === (hoveredId ?? selectedId))

  return (
    <div
      className="relative w-full select-none"
      onMouseLeave={() => setHoveredId(null)}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          setHoveredId(null)
          setSelectedId(null)
        }
      }}
    >
      <img
        src={worldMap}
        alt="World map of DNS resolver locations"
        className="h-auto w-full opacity-60 dark:opacity-40"
        draggable={false}
      />

      {servers.map((server) => {
        if (server.x === undefined || server.y === undefined) return null
        const location = [server.city, server.country]
          .filter(Boolean)
          .join(", ")
        return (
          <button
            key={server.id}
            type="button"
            aria-label={`${location}, ${DNS_STATUS_LABELS[server.status]}${server.ip !== "—" ? `, ${server.ip}` : ""}`}
            aria-pressed={selectedId === server.id}
            className="absolute grid size-6 -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-full focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-primary"
            style={{ left: `${server.x}%`, top: `${server.y}%` }}
            onMouseEnter={() => setHoveredId(server.id)}
            onMouseLeave={() => setHoveredId(null)}
            onClick={() =>
              setSelectedId(selectedId === server.id ? null : server.id)
            }
          >
            {(server.status === "ok" || server.status === "warning") && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute hidden size-3 rounded-full border-2 motion-safe:block motion-safe:animate-dns-pin"
                style={{
                  borderColor: PIN_COLORS[server.status],
                  animationDelay: `${-(server.id % 12) * 190}ms`,
                }}
              />
            )}
            <span
              aria-hidden="true"
              className="relative size-3 rounded-full border-2 border-background shadow-md"
              style={{ background: PIN_COLORS[server.status] }}
            />
          </button>
        )
      })}

      {tooltip && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute z-20 w-40 -translate-x-1/2 -translate-y-full rounded-lg border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-xl"
          style={{
            left: `clamp(5rem, ${tooltip.x}%, calc(100% - 5rem))`,
            top: `calc(${tooltip.y}% - 12px)`,
          }}
        >
          <div className="font-semibold">
            {tooltip.flag}{" "}
            {[tooltip.city, tooltip.country].filter(Boolean).join(", ")}
          </div>
          {tooltip.ip !== "—" && (
            <div className="mt-0.5 break-all text-muted-foreground">
              {tooltip.ip}
            </div>
          )}
          <div className="mt-0.5 font-medium">
            {DNS_STATUS_LABELS[tooltip.status]}
          </div>
        </div>
      )}
    </div>
  )
}
