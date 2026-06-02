import { useState, useMemo, useEffect } from "react";
import { useAllTasks } from "@/hooks/useTasks";
import { useAllUsers } from "@/hooks/useUsers";
import { calculateUserScore } from "@/utils/scoring";
import SearchFilter from "@/components/SearchFilter";
import useFilterStore from "@/store/filterStore";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { format, isWithinInterval } from "date-fns";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import "jspdf-autotable";
import { FileText, FileSpreadsheet, Info } from "lucide-react";
import { collection, query, onSnapshot, orderBy } from "firebase/firestore";
import { db, isFirebaseConfigured } from "@/lib/firebase";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
} from "recharts";

// Grade config
const GRADE_CONFIG = {
  A: { color: "text-green-700", bg: "bg-green-100", label: "Excellent" },
  B: { color: "text-blue-700", bg: "bg-blue-100", label: "Good" },
  C: { color: "text-amber-700", bg: "bg-amber-100", label: "Average" },
  D: { color: "text-red-700", bg: "bg-red-100", label: "Needs Improvement" },
};

const SCORE_BREAKDOWN_EXPLANATION = [
  {
    key: "completion",
    label: "Completion Score",
    max: 50,
    description: "Based on tasks marked Done vs total assigned tasks.",
    formula: "(Done Tasks ÷ Total Tasks) × 50",
    color: "bg-green-500",
  },
  {
    key: "timeliness",
    label: "Timeliness Score",
    max: 30,
    description: "Based on how many Done tasks were completed on or before their PDC date.",
    formula: "(On-Time Done ÷ Total Done) × 30",
    color: "bg-blue-500",
  },
  {
    key: "consistency",
    label: "Consistency Score",
    max: 20,
    description: "Based on how regularly daily updates are submitted on working days this month.",
    formula: "(Update Days ÷ Working Days) × 20",
    color: "bg-violet-500",
  },
];

export default function Reports() {
  const { tasks, loading: tasksLoading } = useAllTasks();
  const { users, loading: usersLoading } = useAllUsers();
  const [allUpdates, setAllUpdates] = useState([]);
  const [updatesLoading, setUpdatesLoading] = useState(true);

  // Fetch all daily updates globally for accurate scoring
  useEffect(() => {
    if (!isFirebaseConfigured) { 
      const t = setTimeout(() => { setUpdatesLoading(false); }, 0); 
      return () => clearTimeout(t); 
    }
    const q = query(collection(db, "dailyUpdates"), orderBy("date", "desc"));
    const unsub = onSnapshot(q, (snap) => {
      setAllUpdates(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setUpdatesLoading(false);
    });
    return () => unsub();
  }, []);

  const [activeTab, setActiveTab] = useState("team");
  const { filters } = useFilterStore();
  const loading = tasksLoading || usersLoading || updatesLoading;

  const uniqueSprints = useMemo(() => Array.from(new Set(tasks.map(t => t.sprint).filter(Boolean))), [tasks]);
  const uniqueProjects = useMemo(() => Array.from(new Set(tasks.map(t => t.projectName).filter(Boolean))), [tasks]);

  const filteredTasks = useMemo(() => {
    const validUserIds = new Set(users.map(u => u.id));
    return tasks.filter(t => {
      if (!validUserIds.has(t.userId)) return false;
      if (filters.user && t.userId !== filters.user) return false;
      if (filters.project && t.projectName !== filters.project) return false;
      if (filters.sprint && t.sprint !== filters.sprint) return false;
      if (filters.status && t.status !== filters.status) return false;
      if (filters.priority && t.priority !== filters.priority) return false;
      if (filters.dateRange?.from && filters.dateRange?.to) {
        const pdc = t.pdc?.toDate ? t.pdc.toDate() : new Date(t.pdc);
        if (!isWithinInterval(pdc, { start: filters.dateRange.from, end: filters.dateRange.to })) return false;
      }
      return true;
    });
  }, [tasks, filters, users]);

  const teamData = useMemo(() => {
    return users.map(user => {
      const userTasks = filteredTasks.filter(t => t.userId === user.id);
      return {
        name: user.name,
        total: userTasks.length,
        done: userTasks.filter(t => t.status === "Done").length,
        delayed: userTasks.filter(t => t.status === "Delayed" || (t.pdcMissed && t.status !== "Done")).length,
      };
    });
  }, [users, filteredTasks]);

  const userPerformanceData = useMemo(() => {
    const validUserIds = new Set(users.map(u => u.id));
    const nonAdminUpdates = allUpdates.filter(u => validUserIds.has(u.userId));

    return users.map(user => {
      const userTasks = filteredTasks.filter(t => t.userId === user.id);
      const userUpdates = nonAdminUpdates.filter(u => u.userId === user.id);
      const scoreData = calculateUserScore(userTasks, userUpdates);
      const total = userTasks.length;
      const done = userTasks.filter(t => t.status === "Done").length;
      const delayed = userTasks.filter(t => t.pdcMissed && t.status !== "Done").length;
      const onTimeCount = userTasks.filter(t => {
        if (t.status !== "Done" || !t.completedAt || !t.pdc) return false;
        const cd = t.completedAt?.toDate ? t.completedAt.toDate() : new Date(t.completedAt);
        const pdc = t.pdc?.toDate ? t.pdc.toDate() : new Date(t.pdc);
        return cd <= pdc;
      }).length;
      return {
        id: user.id,
        name: user.name,
        score: scoreData.score,
        grade: scoreData.grade,
        breakdown: scoreData.breakdown,
        done,
        total,
        delayed,
        onTime: onTimeCount,
        updateDays: userUpdates.length,
      };
    }).sort((a, b) => b.score - a.score);
  }, [users, filteredTasks, allUpdates]);

  const exportToExcel = () => {
    let dataToExport = [];
    let filename = "Report.xlsx";
    if (activeTab === "team") {
      dataToExport = teamData;
      filename = "Team_Summary.xlsx";
    } else if (activeTab === "performance") {
      dataToExport = userPerformanceData.map(r => ({
        User: r.name, Score: r.score, Grade: r.grade,
        "Done Tasks": r.done, "Total Tasks": r.total, "Delayed": r.delayed,
        "On-Time Done": r.onTime, "Completion pts": r.breakdown.completion,
        "Timeliness pts": r.breakdown.timeliness, "Consistency pts": r.breakdown.consistency,
      }));
      filename = "User_Performance.xlsx";
    } else if (activeTab === "delayed") {
      dataToExport = filteredTasks.filter(t => t.status === "Delayed" || (t.pdcMissed && t.status !== "Done")).map(t => ({
        Title: t.title, User: t.userName, Project: t.projectName, PDC: t.pdc?.toDate ? format(t.pdc.toDate(), 'PP') : ''
      }));
      filename = "Delayed_Tasks.xlsx";
    }
    if (dataToExport.length === 0) return;
    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Report");
    XLSX.writeFile(workbook, filename);
  };

  const exportToPDF = () => {
    const doc = new jsPDF();
    doc.text("DailySync Report", 14, 15);
    doc.setFontSize(10);
    doc.text(`Generated on: ${format(new Date(), "PPpp")}`, 14, 22);
    let head = [];
    let body = [];
    if (activeTab === "team") {
      doc.text("Team Summary", 14, 30);
      head = [["User", "Total Tasks", "Done", "Delayed"]];
      body = teamData.map(r => [r.name, r.total, r.done, r.delayed]);
    } else if (activeTab === "performance") {
      doc.text("User Performance", 14, 30);
      head = [["User", "Score", "Grade", "Done", "Delayed", "Completion", "Timeliness", "Consistency"]];
      body = userPerformanceData.map(r => [r.name, r.score, r.grade, r.done, r.delayed, r.breakdown.completion, r.breakdown.timeliness, r.breakdown.consistency]);
    } else if (activeTab === "delayed") {
      doc.text("Delayed Tasks", 14, 30);
      head = [["Title", "User", "Project", "PDC"]];
      const delayed = filteredTasks.filter(t => t.status === "Delayed" || (t.pdcMissed && t.status !== "Done"));
      body = delayed.map(t => [t.title, t.userName || "Unknown", t.projectName || "-", t.pdc?.toDate ? format(t.pdc.toDate(), 'PP') : '']);
    }
    doc.autoTable({ startY: 35, head, body, theme: "grid" });
    doc.save(`DailySync_${activeTab}_Report.pdf`);
  };

  return (
    <div className="p-6">
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-slate-800">Reports</h2>
          <p className="mt-1 text-sm text-muted-foreground">Generate and export analytics.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={exportToExcel} disabled={loading}>
            <FileSpreadsheet className="mr-2 h-4 w-4 text-green-600" /> Export Excel
          </Button>
          <Button variant="outline" onClick={exportToPDF} disabled={loading}>
            <FileText className="mr-2 h-4 w-4 text-red-600" /> Export PDF
          </Button>
        </div>
      </div>

      <SearchFilter availableProjects={uniqueProjects} availableSprints={uniqueSprints} />

      <div className="mt-6 bg-white border rounded-lg p-6 shadow-sm">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="team">Team Summary</TabsTrigger>
            <TabsTrigger value="delayed">Delayed Tasks</TabsTrigger>
            <TabsTrigger value="performance">User Performance</TabsTrigger>
          </TabsList>

          {/* ── Team Summary ── */}
          <TabsContent value="team" className="space-y-6">
            <div className="h-72 w-full">
              {loading ? <Skeleton className="h-full w-full" /> : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={teamData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="total" fill="#94a3b8" name="Total" />
                    <Bar dataKey="done" fill="#22c55e" name="Done" />
                    <Bar dataKey="delayed" fill="#ef4444" name="Delayed" />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="p-3 font-medium">User</th>
                    <th className="p-3 font-medium">Total Tasks</th>
                    <th className="p-3 font-medium">Done</th>
                    <th className="p-3 font-medium">Delayed</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-slate-700">
                  {teamData.map((row, i) => (
                    <tr key={i}>
                      <td className="p-3">{row.name}</td>
                      <td className="p-3">{row.total}</td>
                      <td className="p-3 text-green-600 font-semibold">{row.done}</td>
                      <td className="p-3 text-red-600 font-semibold">{row.delayed}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </TabsContent>

          {/* ── User Performance ── */}
          <TabsContent value="performance" className="space-y-6">
            {/* Score Breakdown Explanation */}
            <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
              <div className="flex items-start gap-2 mb-3">
                <Info className="h-4 w-4 text-blue-500 mt-0.5 shrink-0" />
                <p className="text-sm font-semibold text-blue-800">How Scores Are Calculated (Max 100 pts)</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {SCORE_BREAKDOWN_EXPLANATION.map(item => (
                  <div key={item.key} className="bg-white rounded-lg p-3 border border-blue-100 shadow-sm">
                    <div className="flex items-center gap-2 mb-1">
                      <div className={`w-2 h-2 rounded-full ${item.color}`} />
                      <span className="text-xs font-bold text-slate-700">{item.label}</span>
                      <span className="ml-auto text-xs font-semibold text-slate-400">/{item.max} pts</span>
                    </div>
                    <p className="text-xs text-slate-500 mb-1">{item.description}</p>
                    <code className="text-[10px] text-slate-400 bg-slate-50 px-1.5 py-0.5 rounded">{item.formula}</code>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-3">
                {Object.entries(GRADE_CONFIG).map(([g, cfg]) => (
                  <span key={g} className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full ${cfg.bg} ${cfg.color}`}>
                    Grade {g} — {cfg.label}
                    <span className="font-normal opacity-70">
                      {g === "A" ? "(≥85)" : g === "B" ? "(≥70)" : g === "C" ? "(≥55)" : "(<55)"}
                    </span>
                  </span>
                ))}
              </div>
            </div>

            {/* Score Bar Chart */}
            <div className="h-64 w-full">
              {loading ? <Skeleton className="h-full w-full" /> : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={userPerformanceData} margin={{ top: 5, right: 10, left: -15, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const d = payload[0].payload;
                        return (
                          <div className="bg-white border border-slate-200 shadow-lg rounded-lg p-3 text-xs space-y-1">
                            <p className="font-bold text-slate-800 mb-1">{d.name}</p>
                            <p>Score: <span className="font-semibold text-blue-600">{d.score}/100</span></p>
                            <p>Grade: <span className={`font-bold ${GRADE_CONFIG[d.grade]?.color}`}>{d.grade} — {GRADE_CONFIG[d.grade]?.label}</span></p>
                            <hr className="my-1" />
                            <p>Completion: <span className="font-semibold text-green-600">{d.breakdown?.completion}/50</span></p>
                            <p>Timeliness: <span className="font-semibold text-blue-600">{d.breakdown?.timeliness}/30</span></p>
                            <p>Consistency: <span className="font-semibold text-violet-600">{d.breakdown?.consistency}/20</span></p>
                          </div>
                        );
                      }}
                    />
                    <Bar dataKey="score" name="Score" radius={[6, 6, 0, 0]}>
                      {userPerformanceData.map((entry) => (
                        <Cell
                          key={entry.id}
                          fill={
                            entry.score >= 85 ? "#22c55e"
                            : entry.score >= 70 ? "#3b82f6"
                            : entry.score >= 55 ? "#f59e0b"
                            : "#ef4444"
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Performance Table */}
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-sm bg-white">
                <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
                  <tr>
                    <th className="p-3 font-semibold">#</th>
                    <th className="p-3 font-semibold">User</th>
                    <th className="p-3 font-semibold text-center">Score</th>
                    <th className="p-3 font-semibold text-center">Grade</th>
                    <th className="p-3 font-semibold text-center">Done</th>
                    <th className="p-3 font-semibold text-center">Total</th>
                    <th className="p-3 font-semibold text-center">Delayed</th>
                    <th className="p-3 font-semibold text-center" title="Completion pts / 50">Comp. (/50)</th>
                    <th className="p-3 font-semibold text-center" title="Timeliness pts / 30">Time. (/30)</th>
                    <th className="p-3 font-semibold text-center" title="Consistency pts / 20">Cons. (/20)</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-slate-700">
                  {userPerformanceData.map((row, i) => {
                    const gcfg = GRADE_CONFIG[row.grade] || GRADE_CONFIG.D;
                    return (
                      <tr key={row.id} className={`hover:bg-slate-50 transition-colors ${i === 0 ? "bg-yellow-50/40" : ""}`}>
                        <td className="p-3 text-slate-400 font-mono text-xs">{i + 1}</td>
                        <td className="p-3 font-semibold text-slate-800">{row.name}</td>
                        <td className="p-3 text-center">
                          <div className="flex flex-col items-center gap-1">
                            <span className="text-lg font-black text-blue-600">{row.score}</span>
                            <div className="w-16 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                              <div className="h-full rounded-full bg-blue-500 transition-all" style={{ width: `${row.score}%` }} />
                            </div>
                          </div>
                        </td>
                        <td className="p-3 text-center">
                          <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-bold ${gcfg.bg} ${gcfg.color}`}>
                            {row.grade} <span className="font-normal hidden sm:inline">— {gcfg.label}</span>
                          </span>
                        </td>
                        <td className="p-3 text-center text-green-600 font-semibold">{row.done}</td>
                        <td className="p-3 text-center text-slate-500">{row.total}</td>
                        <td className="p-3 text-center">
                          <span className={row.delayed > 0 ? "text-red-600 font-semibold" : "text-slate-400"}>{row.delayed}</span>
                        </td>
                        <td className="p-3 text-center">
                          <span className="font-semibold text-green-600">{row.breakdown?.completion ?? "—"}</span>
                          <span className="text-slate-300 text-xs">/50</span>
                        </td>
                        <td className="p-3 text-center">
                          <span className="font-semibold text-blue-600">{row.breakdown?.timeliness ?? "—"}</span>
                          <span className="text-slate-300 text-xs">/30</span>
                        </td>
                        <td className="p-3 text-center">
                          <span className="font-semibold text-violet-600">{row.breakdown?.consistency ?? "—"}</span>
                          <span className="text-slate-300 text-xs">/20</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </TabsContent>

          {/* ── Delayed Tasks ── */}
          <TabsContent value="delayed" className="space-y-6">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="p-3 font-medium">Title</th>
                    <th className="p-3 font-medium">User</th>
                    <th className="p-3 font-medium">Project</th>
                    <th className="p-3 font-medium">PDC</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-slate-700">
                  {filteredTasks.filter(t => t.status === "Delayed" || (t.pdcMissed && t.status !== "Done")).map((row, i) => (
                    <tr key={i}>
                      <td className="p-3 font-medium">{row.title}</td>
                      <td className="p-3">{row.userName}</td>
                      <td className="p-3">{row.projectName}</td>
                      <td className="p-3 text-red-500 font-semibold">{row.pdc?.toDate ? format(row.pdc.toDate(), 'PP') : ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
