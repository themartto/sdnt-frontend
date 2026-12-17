const API_URL = (
  import.meta.env.VITE_API_URL?.trim() || "https://api.sdnt.info"
).replace(/\/+$/, "")

export function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

export function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string")
}

export async function fetchApi<T>(
  path: string,
  isResult: (value: unknown) => value is T,
  signal: AbortSignal
): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${API_URL}${path}`, { signal })
  } catch {
    throw new Error("Could not reach the lookup service. Try again.")
  }

  const data: unknown = await response.json().catch(() => null)
  if (isObject(data) && typeof data.error === "string" && data.error.trim()) {
    throw new Error(data.error)
  }
  if (!response.ok) {
    throw new Error(
      `The lookup service returned HTTP ${response.status}. Try again.`
    )
  }
  if (!isResult(data)) {
    throw new Error(
      "The lookup service returned an unexpected response. Try again."
    )
  }
  return data
}
