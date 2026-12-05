"use client"

import Link from "next/link"
import { Bell, BellRing, CheckCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useAuth } from "@/contexts/auth-context"
import { useNotifications } from "@/contexts/notification-context"
import { cn } from "@/lib/utils"

interface NotificationBellProps {
  className?: string
  iconClassName?: string
}

export function NotificationBell({ className, iconClassName }: NotificationBellProps) {
  const { isAuthenticated } = useAuth()
  const {
    notifications,
    unreadCount,
    permission,
    supported,
    requestPermission,
    markAsRead,
    markAllAsRead,
  } = useNotifications()

  if (!isAuthenticated) return null

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={cn("relative", className)}
          aria-label={`Notifications${unreadCount ? ` (${unreadCount} unread)` : ""}`}
          title="Notifications"
        >
          {unreadCount > 0 ? <BellRing className={iconClassName} /> : <Bell className={iconClassName} />}
          {unreadCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(22rem,calc(100vw-2rem))] p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div>
            <p className="font-semibold">Notifications</p>
            <p className="text-xs text-muted-foreground">
              {unreadCount ? `${unreadCount} unread` : "You are all caught up"}
            </p>
          </div>
          {unreadCount > 0 && (
            <Button type="button" variant="ghost" size="sm" className="gap-1 text-xs" onClick={markAllAsRead}>
              <CheckCheck className="h-3.5 w-3.5" />
              Mark all read
            </Button>
          )}
        </div>

        {supported && permission !== "granted" && (
          <div className="border-b bg-primary/5 px-4 py-3 text-sm">
            <p className="font-medium">Turn on alert notifications</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Get an alert and sound when your order changes or a new order arrives.
            </p>
            {permission === "default" ? (
              <Button type="button" size="sm" className="mt-2" onClick={requestPermission}>
                Allow notifications
              </Button>
            ) : (
              <p className="mt-2 text-xs text-destructive">Notifications are blocked in browser settings.</p>
            )}
          </div>
        )}

        <ScrollArea className="max-h-96">
          {notifications.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">No notifications yet.</p>
          ) : (
            <div className="divide-y">
              {notifications.map((notification) => (
                <Link
                  key={notification._id}
                  href={notification.data?.url || "/"}
                  onClick={() => markAsRead(notification._id)}
                  className={cn(
                    "block px-4 py-3 transition-colors hover:bg-muted/70",
                    !notification.isRead && "bg-primary/5",
                  )}
                >
                  <div className="flex items-start gap-2">
                    {!notification.isRead && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />}
                    <div className={cn(!notification.isRead && "-ml-0.5")}>
                      <p className="text-sm font-medium">{notification.title}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{notification.message}</p>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        {new Date(notification.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  )
}
