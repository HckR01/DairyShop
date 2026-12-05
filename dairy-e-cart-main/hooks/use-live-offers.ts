"use client"

import { useCallback, useEffect, useState } from "react"
import { getApiUrl } from "@/lib/api-config"
import type { Offer } from "@/lib/offer"

export function useLiveOffers(refreshEveryMs = 30000) {
  const [offers, setOffers] = useState<Offer[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      const response = await fetch(`${getApiUrl()}/offers`, { cache: "no-store" })
      if (!response.ok) {
        throw new Error("Could not load offers")
      }

      const data = await response.json()
      setOffers(Array.isArray(data) ? data : [])
      setError(null)
    } catch (fetchError) {
      console.warn("Could not load live offers", fetchError)
      setError("Offers are temporarily unavailable")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()

    const refreshIfVisible = () => {
      if (document.visibilityState === "visible") refresh()
    }

    const interval = window.setInterval(refreshIfVisible, refreshEveryMs)
    document.addEventListener("visibilitychange", refreshIfVisible)

    return () => {
      window.clearInterval(interval)
      document.removeEventListener("visibilitychange", refreshIfVisible)
    }
  }, [refresh, refreshEveryMs])

  return { offers, loading, error, refresh }
}
