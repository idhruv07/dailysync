// src/pages/Unauthorized.jsx
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ShieldOff } from "lucide-react";

export default function Unauthorized() {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-sm animate-fade-in text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-50">
          <ShieldOff className="h-7 w-7 text-red-500" />
        </div>
        <h1 className="text-xl font-semibold text-slate-800">Access Denied</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          You do not have permission to view this page.
        </p>
        <Button
          id="unauthorized-back"
          variant="outline"
          className="mt-6"
          onClick={() => navigate("/dashboard", { replace: true })}
        >
          Go to Dashboard
        </Button>
      </div>
    </div>
  );
}
