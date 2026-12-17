import { useEffect, useState } from "react"
import { fetchApi } from "./api"

type LookupState<T> =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ok"; data: T }

export function useLookup<T>(
  path: string | null,
  isResult: (value: unknown) => value is T
) {
  const [state, setState] = useState<LookupState<T>>({ status: "loading" })

  useEffect(() => {
    if (!path) return
    const controller = new AbortController()

    fetchApi(path, isResult, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setState({ status: "ok", data })
      })
      .catch((error: Error) => {
        if (!controller.signal.aborted)
          setState({ status: "error", message: error.message })
      })

    return () => controller.abort()
  }, [path, isResult])

  return path ? state : ({ status: "idle" } as const)
}
