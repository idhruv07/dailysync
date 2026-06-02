// src/components/widgets/user/QuickUpdate.jsx
import WidgetContainer from "../WidgetContainer";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function QuickUpdate() {
  const navigate = useNavigate();

  return (
    <WidgetContainer title="Quick Action">
      <div className="flex h-full flex-col items-center justify-center p-4 text-center">
        <p className="mb-4 text-sm text-slate-600">Ready to wrap up for the day?</p>
        <Button onClick={() => navigate("/daily-update")} className="w-full">
          <Plus className="mr-2 h-4 w-4" /> Log Daily Progress
        </Button>
      </div>
    </WidgetContainer>
  );
}
