// src/App.jsx
import { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import useAuthStore from "@/store/authStore";
import { isFirebaseConfigured } from "@/lib/firebase";
import RoleGuard from "@/components/RoleGuard";
import { Toaster } from "@/components/ui/toaster";
import Layout from "@/components/layout/Layout";
import Login from "@/pages/Login";
import ChangePassword from "@/pages/ChangePassword";
import Dashboard from "@/pages/Dashboard";
import AdminDashboard from "@/pages/AdminDashboard";
import DailyUpdate from "@/pages/DailyUpdate";
import MyTasks from "@/pages/MyTasks";
import ScrumBoard from "@/pages/ScrumBoard";
import UserManagement from "@/pages/admin/UserManagement";
import Reports from "@/pages/admin/Reports";
import UserDetail from "@/pages/admin/UserDetail";
import Analytics from "@/pages/admin/Analytics";
import Profile from "@/pages/Profile";
import Unauthorized from "@/pages/Unauthorized";
import { AlertCircle } from "lucide-react";
import usePageTitle from "@/hooks/usePageTitle";

function TitleUpdater() {
  usePageTitle();
  return null;
}

function FirebaseNotConfigured() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-lg animate-fade-in text-center">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50">
          <AlertCircle className="h-8 w-8 text-amber-500" />
        </div>
        <h1 className="text-2xl font-bold text-slate-800">Firebase Not Configured</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          DailySync needs Firebase credentials to run. Follow these steps:
        </p>
        <div className="mx-auto mt-6 max-w-md rounded-lg border bg-white p-5 text-left">
          <ol className="space-y-3 text-sm text-slate-600">
            <li className="flex gap-2">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">1</span>
              <span>Copy <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-mono">.env.example</code> → <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-mono">.env</code></span>
            </li>
            <li className="flex gap-2">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">2</span>
              <span>Fill in your Firebase project credentials</span>
            </li>
            <li className="flex gap-2">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">3</span>
              <span>Restart the dev server with <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-mono">npm run dev</code></span>
            </li>
          </ol>
        </div>
        <p className="mt-5 text-xs text-muted-foreground">
          DailySync — Team Progress Tracker
        </p>
      </div>
    </div>
  );
}

export default function App() {
  const initAuth = useAuthStore((s) => s.initAuth);
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    const unsubscribe = initAuth();
    return () => unsubscribe();
  }, [initAuth]);

  if (!isFirebaseConfigured) {
    return <FirebaseNotConfigured />;
  }

  return (
    <BrowserRouter>
      <TitleUpdater />
      <Routes>
        {/* Public routes */}
        <Route
          path="/login"
          element={user ? <Navigate to="/dashboard" replace /> : <Login />}
        />

        {/* Protected routes wrapped in Layout */}
        <Route element={<Layout />}>
          <Route
            path="/change-password"
            element={
              <RoleGuard>
                <ChangePassword />
              </RoleGuard>
            }
          />

          <Route
            path="/dashboard"
            element={
              <RoleGuard allowedRoles={["admin", "user"]}>
                <Dashboard />
              </RoleGuard>
            }
          />

          <Route
            path="/admin"
            element={
              <RoleGuard allowedRoles={["admin"]}>
                <AdminDashboard />
              </RoleGuard>
            }
          />

          <Route
            path="/tasks"
            element={
              <RoleGuard allowedRoles={["admin", "user"]}>
                <MyTasks />
              </RoleGuard>
            }
          />

          <Route
            path="/scrum"
            element={
              <RoleGuard allowedRoles={["admin", "user"]}>
                <ScrumBoard />
              </RoleGuard>
            }
          />
          <Route
            path="/admin/users"
            element={
              <RoleGuard allowedRoles={["admin"]}>
                <UserManagement />
              </RoleGuard>
            }
          />
          <Route
            path="/admin/users/:userId"
            element={
              <RoleGuard allowedRoles={["admin"]}>
                <UserDetail />
              </RoleGuard>
            }
          />

          <Route
            path="/admin/reports"
            element={
              <RoleGuard allowedRoles={["admin"]}>
                <Reports />
              </RoleGuard>
            }
          />

          <Route
            path="/admin/analytics"
            element={
              <RoleGuard allowedRoles={["admin"]}>
                <Analytics />
              </RoleGuard>
            }
          />

          <Route
            path="/profile"
            element={
              <RoleGuard allowedRoles={["admin", "user"]}>
                <Profile />
              </RoleGuard>
            }
          />
        </Route>

        <Route
          path="/daily-update"
          element={
            <RoleGuard allowedRoles={["admin", "user"]}>
              <DailyUpdate />
            </RoleGuard>
          }
        />

        <Route path="/unauthorized" element={<Unauthorized />} />

        {/* Default redirect */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>

      {/* Global toast renderer */}
      <Toaster />
    </BrowserRouter>
  );
}
