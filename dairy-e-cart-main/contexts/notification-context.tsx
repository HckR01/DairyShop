"use client"

import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { useAuth } from "@/contexts/auth-context"
import { getApiUrl } from "@/lib/api-config"

export interface AppNotification {
  _id: string
  title: string
  message: string
  type: "order" | "status" | "offer" | "system"
  data?: { order?: string; offer?: string; url?: string }
  isRead: boolean
  createdAt: string
}

type BrowserPermission = NotificationPermission | "unsupported"

interface NotificationContextType {
  notifications: AppNotification[]
  unreadCount: number
  permission: BrowserPermission
  supported: boolean
  refreshNotifications: () => Promise<void>
  requestPermission: () => Promise<BrowserPermission>
  markAsRead: (id: string) => Promise<void>
  markAllAsRead: () => Promise<void>
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined)

const getBrowserPermission = (): BrowserPermission => {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported"
  return Notification.permission
}

const playNotificationSound = () => {
  if (typeof window === "undefined") return

  try {
    const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioContextClass) return

    const context = new AudioContextClass()
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.type = "sine"
    oscillator.frequency.setValueAtTime(740, context.currentTime)
    oscillator.frequency.exponentialRampToValueAtTime(520, context.currentTime + 0.22)
    gain.gain.setValueAtTime(0.0001, context.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.08, context.currentTime + 0.03)
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.32)
    oscillator.connect(gain)
    gain.connect(context.destination)
    oscillator.start()
    oscillator.stop(context.currentTime + 0.34)
    oscillator.addEventListener("ended", () => context.close())
  } catch {
    // Some browsers block sound until the user has interacted with the app.
  }
}

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth()
  const [notifications, setNotifications] = useState<AppNotification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [permission, setPermission] = useState<BrowserPermission>(getBrowserPermission)
  const knownNotificationIds = useRef(new Set<string>())
  const hasLoaded = useRef(false)

  const showBrowserNotification = useCallback((notification: AppNotification) => {
    if (getBrowserPermission() !== "granted") return

    const options: NotificationOptions = {
      body: notification.message,
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      tag: notification._id,
      data: { url: notification.data?.url || "/" },
    }

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.ready
        .then((registration) => registration.showNotification(notification.title, options))
        .catch(() => new Notification(notification.title, options))
      return
    }

    new Notification(notification.title, options)
  }, [])

  const refreshNotifications = useCallback(async () => {
    const token = typeof window === "undefined" ? null : localStorage.getItem("token")
    if (!isAuthenticated || !token) {
      setNotifications([])
      setUnreadCount(0)
      knownNotificationIds.current.clear()
      hasLoaded.current = false
      return
    }

    try {
      const response = await fetch(`${getApiUrl()}/notifications`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      })
      if (!response.ok) return

      const data = await response.json()
      const latest = Array.isArray(data.notifications) ? data.notifications : []
      const newNotifications = latest.filter(
        (notification: AppNotification) => !knownNotificationIds.current.has(notification._id),
      )

      latest.forEach((notification: AppNotification) => knownNotificationIds.current.add(notification._id))
      setNotifications(latest)
      setUnreadCount(Number(data.unreadCount) || 0)

      if (hasLoaded.current && newNotifications.length > 0) {
        const newest = newNotifications[0]
        toast.info(newest.title, { description: newest.message })
        showBrowserNotification(newest)
        playNotificationSound()
      }
      hasLoaded.current = true
    } catch (error) {
      console.warn("Could not refresh notifications", error)
    }
  }, [isAuthenticated, showBrowserNotification])

  useEffect(() => {
    setPermission(getBrowserPermission())
  }, [])

  useEffect(() => {
    if (!isAuthenticated) {
      refreshNotifications()
      return
    }

    refreshNotifications()
    const refreshIfVisible = () => {
      if (document.visibilityState === "visible") refreshNotifications()
    }
    const interval = window.setInterval(refreshIfVisible, 20000)
    document.addEventListener("visibilitychange", refreshIfVisible)

    return () => {
      window.clearInterval(interval)
      document.removeEventListener("visibilitychange", refreshIfVisible)
    }
  }, [isAuthenticated, refreshNotifications])

  const requestPermission = useCallback(async (): Promise<BrowserPermission> => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      toast.error("Notifications are not supported in this browser")
      return "unsupported"
    }

    const result = await Notification.requestPermission()
    setPermission(result)
    if (result === "granted") {
      toast.success("Notifications enabled")
    } else if (result === "denied") {
      toast.error("Notifications are blocked. Enable them in your browser settings.")
    }
    return result
  }, [])

  const markAsRead = useCallback(async (id: string) => {
    const token = localStorage.getItem("token")
    if (!token) return

    setNotifications((current) => current.map((notification) => (
      notification._id === id ? { ...notification, isRead: true } : notification
    )))
    setUnreadCount((current) => Math.max(0, current - 1))

    try {
      await fetch(`${getApiUrl()}/notifications/${id}/read`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
      })
    } catch (error) {
      console.warn("Could not mark notification as read", error)
      refreshNotifications()
    }
  }, [refreshNotifications])

  const markAllAsRead = useCallback(async () => {
    const token = localStorage.getItem("token")
    if (!token) return

    setNotifications((current) => current.map((notification) => ({ ...notification, isRead: true })))
    setUnreadCount(0)

    try {
      await fetch(`${getApiUrl()}/notifications/read-all`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
      })
    } catch (error) {
      console.warn("Could not mark notifications as read", error)
      refreshNotifications()
    }
  }, [refreshNotifications])

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        permission,
        supported: permission !== "unsupported",
        refreshNotifications,
        requestPermission,
        markAsRead,
        markAllAsRead,
      }}
    >
      {children}
    </NotificationContext.Provider>
  )
}

export function useNotifications() {
  const context = useContext(NotificationContext)
  if (!context) {
    throw new Error("useNotifications must be used within a NotificationProvider")
  }
  return context
}
