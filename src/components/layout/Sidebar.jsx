import { NavLink } from "react-router-dom";
import useAuthStore from "@/store/authStore";
import {
  LayoutDashboard,
  CheckSquare,
  KanbanSquare,
  LogOut,
  ShieldAlert,
  Users,
  FileText,
  User,
  BarChart3,
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function Sidebar() {
  const { user, role, logout } = useAuthStore();

  const navItems = [
    {
      title: "Dashboard",
      href: "/dashboard",
      icon: LayoutDashboard,
      roles: ["user", "admin"],
    },
    {
      title: "Admin Panel",
      href: "/admin",
      icon: ShieldAlert,
      roles: ["admin"],
    },
    {
      title: "Users",
      href: "/admin/users",
      icon: Users,
      roles: ["admin"],
    },
    {
      title: "Reports",
      href: "/admin/reports",
      icon: FileText,
      roles: ["admin"],
    },
    {
      title: "Analytics",
      href: "/admin/analytics",
      icon: BarChart3,
      roles: ["admin"],
    },
    {
      title: "My Tasks",
      href: "/tasks",
      icon: CheckSquare,
      roles: ["user", "admin"],
    },
    {
      title: "Scrum Board",
      href: "/scrum",
      icon: KanbanSquare,
      roles: ["user", "admin"],
    },
    {
      title: "Profile",
      href: "/profile",
      icon: User,
      roles: ["user", "admin"],
    },
  ];

  const filteredItems = navItems.filter((item) => item.roles.includes(role));

  return (
    <aside className="fixed left-0 top-0 z-40 flex h-screen lg:w-64 w-16 flex-col border-r bg-white transition-all duration-300">
      {/* Brand */}
      <div className="flex h-16 items-center lg:px-6 px-4 gap-3 border-b">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary">
          <span className="text-sm font-bold text-primary-foreground">D</span>
        </div>
        <span className="text-lg font-bold text-slate-800 tracking-tight hidden lg:block">DailySync</span>
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto py-4">
        <nav className="space-y-1 px-3">
          {filteredItems.map((item) => (
            <NavLink
              key={item.href}
              to={item.href}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-lg lg:px-3 px-0 lg:justify-start justify-center py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                )
              }
              title={item.title}
            >
              <item.icon className="h-5 w-5 shrink-0" />
              <span className="hidden lg:block">{item.title}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      {/* User profile & Logout */}
      <div className="border-t p-4 flex flex-col items-center lg:items-stretch">
        <div className="mb-4 flex items-center lg:gap-3 lg:px-2">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold text-slate-600">
            {user?.name?.charAt(0) || "U"}
          </div>
          <div className="hidden lg:block overflow-hidden flex-1">
            <p className="truncate text-sm font-medium text-slate-800">{user?.name}</p>
            <p className="truncate text-xs capitalize text-muted-foreground">{role}</p>
          </div>
        </div>
        <button
          onClick={logout}
          title="Sign out"
          className="flex w-full items-center justify-center lg:gap-2 rounded-md bg-slate-50 lg:px-3 p-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
        >
          <LogOut className="h-5 w-5 shrink-0" />
          <span className="hidden lg:block">Sign out</span>
        </button>
      </div>
    </aside>
  );
}
