import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const routeNames = {
  "/dashboard": "Dashboard",
  "/admin": "Admin Panel",
  "/admin/users": "User Management",
  "/admin/reports": "Reports",
  "/tasks": "My Tasks",
  "/scrum": "Scrum Board",
  "/profile": "Profile",
  "/daily-update": "Daily Update",
  "/change-password": "Change Password",
  "/login": "Login",
};

export default function usePageTitle() {
  const location = useLocation();

  useEffect(() => {
    const pageName = routeNames[location.pathname] || "Progress Tracker";
    document.title = `DailySync | ${pageName}`;
  }, [location.pathname]);
}
