// src/components/widgets/admin/SprintBurndown.jsx
import WidgetContainer from "../WidgetContainer";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";

/* eslint-disable no-unused-vars */
export default function SprintBurndown({ tasks }) {
  // Simple mock data for burndown since we don't track historical sprint days perfectly yet.
  // In a real app, you'd aggregate task status changes over time.
  const data = [
    { day: "Mon", planned: 50, actual: 50 },
    { day: "Tue", planned: 40, actual: 42 },
    { day: "Wed", planned: 30, actual: 35 },
    { day: "Thu", planned: 20, actual: 25 },
    { day: "Fri", planned: 10, actual: 18 },
  ];

  return (
    <WidgetContainer title="Sprint Burndown">
      <div className="h-full w-full pt-4">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
            <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#64748b" }} />
            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#64748b" }} />
            <Tooltip contentStyle={{ borderRadius: "8px", border: "none", boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)" }} />
            <Legend iconType="circle" wrapperStyle={{ fontSize: "12px", paddingTop: "10px" }} />
            <Line type="monotone" dataKey="planned" stroke="#94a3b8" strokeWidth={2} dot={false} name="Planned Remaining" strokeDasharray="5 5" />
            <Line type="monotone" dataKey="actual" stroke="#0f766e" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} name="Actual Remaining" />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </WidgetContainer>
  );
}
