import { Bell } from "lucide-react";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import useNotifications from "@/hooks/useNotifications";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";

export default function Header() {
  const { notifications, unreadCount, markAsRead } = useNotifications();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-end border-b bg-white px-6 shadow-sm">
      <div className="flex items-center gap-4">
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" className="relative text-slate-500 hover:text-slate-900">
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-80 p-0 mr-4" align="end">
            <div className="flex items-center justify-between border-b px-4 py-3">
              <h4 className="text-sm font-semibold text-slate-800">Notifications</h4>
              <span className="text-xs font-medium text-slate-500">{unreadCount} unread</span>
            </div>
            <div className="max-h-[300px] overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="p-4 text-center text-sm text-slate-500">
                  No notifications yet.
                </div>
              ) : (
                notifications.map((notif) => (
                  <div
                    key={notif.id}
                    className={cn(
                      "flex cursor-pointer flex-col gap-1 border-b p-4 transition-colors hover:bg-slate-50",
                      !notif.read && "bg-slate-50/50"
                    )}
                    onClick={() => {
                      if (!notif.read) markAsRead(notif.id);
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className={cn("text-sm", !notif.read ? "font-medium text-slate-900" : "text-slate-600")}>
                        {notif.message}
                      </p>
                      {!notif.read && (
                        <span className="mt-1 flex h-2 w-2 shrink-0 rounded-full bg-blue-500" />
                      )}
                    </div>
                    {notif.createdAt && (
                      <span className="text-xs text-slate-400">
                        {formatDistanceToNow(notif.createdAt?.toDate ? notif.createdAt.toDate() : new Date(notif.createdAt), { addSuffix: true })}
                      </span>
                    )}
                  </div>
                ))
              )}
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </header>
  );
}
