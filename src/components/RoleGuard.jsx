// src/components/RoleGuard.jsx
import { Navigate, useLocation } from "react-router-dom";
import useAuthStore from "@/store/authStore";
import { Loader2 } from "lucide-react";

/**
 * Route guard component.
 * - Redirects to /login if not authenticated.
 * - Redirects to /unauthorized if role doesn't match allowedRoles.
 * - Redirects to /change-password if passwordChanged === false.
 *
 * @param {{ children: React.ReactNode, allowedRoles?: string[] }} props
 */
export default function RoleGuard({ children, allowedRoles }) {
  const { user, role, loading, passwordChanged } = useAuthStore();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Force password change on first login
  if (
    passwordChanged === false &&
    location.pathname !== "/change-password"
  ) {
    return <Navigate to="/change-password" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children;
}
