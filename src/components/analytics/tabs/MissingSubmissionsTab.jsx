import { useState, useMemo } from "react";
import { format, isWeekend, eachDayOfInterval, startOfMonth, endOfMonth, parseISO, addMonths, subMonths } from "date-fns";
import { cn } from "@/lib/utils";
import useMasterFilterStore from "@/store/masterFilterStore";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CheckCircle2, XCircle, ChevronLeft, ChevronRight } from "lucide-react";

export default function MissingSubmissionsTab({ users, allUpdates }) {
  const { filters } = useMasterFilterStore();

  const activeUsers = useMemo(() => users.filter((u) => u.active), [users]);
  const [selectedDate, setSelectedDate] = useState(null);

  const { days, submissionMap, start } = useMemo(() => {
    let start, end;
    if (filters.dateRange?.from && filters.dateRange?.to) {
      start = filters.dateRange.from;
      end = filters.dateRange.to;
    } else if (filters.month) {
      const m = parseISO(`${filters.month}-01`);
      start = startOfMonth(m);
      end = endOfMonth(m);
    } else {
      const now = new Date();
      start = startOfMonth(now);
      end = endOfMonth(now);
    }

    const days = eachDayOfInterval({ start, end });

    // Build a Map: dateStr → Set of userIds who submitted
    const submissionMap = new Map();
    allUpdates.forEach((u) => {
      const d = u.date?.toDate ? u.date.toDate() : null;
      if (!d) return;
      const dateStr = format(d, "yyyy-MM-dd");
      if (!submissionMap.has(dateStr)) submissionMap.set(dateStr, new Set());
      submissionMap.get(dateStr).add(u.userId);
    });

    return { days, submissionMap, start };
  }, [allUpdates, filters]);

  const handlePrevMonth = () => {
    const prev = subMonths(start, 1);
    const mStr = format(prev, "yyyy-MM");
    useMasterFilterStore.setState((s) => ({
      pending: { ...s.pending, month: mStr },
      filters: { ...s.filters, month: mStr },
    }));
  };

  const handleNextMonth = () => {
    const next = addMonths(start, 1);
    const mStr = format(next, "yyyy-MM");
    useMasterFilterStore.setState((s) => ({
      pending: { ...s.pending, month: mStr },
      filters: { ...s.filters, month: mStr },
    }));
  };

  const userRates = useMemo(() => {
    const workingDays = days.filter((d) => !isWeekend(d) && d <= new Date());
    return activeUsers
      .map((u) => {
        const submitted = workingDays.filter((d) => {
          const dateStr = format(d, "yyyy-MM-dd");
          return submissionMap.get(dateStr)?.has(u.id);
        }).length;
        const rate = workingDays.length === 0 ? 0 : Math.round((submitted / workingDays.length) * 100);
        return { ...u, submitted, total: workingDays.length, rate };
      })
      .sort((a, b) => a.rate - b.rate);
  }, [activeUsers, days, submissionMap]);

  return (
    <div className="space-y-8">
      {/* Calendar Grid */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <div className="flex items-center justify-between mb-5">
          <h4 className="text-sm font-bold text-slate-700">Submission Calendar ({format(start, "MMMM yyyy")})</h4>
          <div className="flex gap-2">
            <button onClick={handlePrevMonth} className="p-1 hover:bg-slate-100 rounded-md transition-colors" title="Previous Month">
              <ChevronLeft className="w-5 h-5 text-slate-500" />
            </button>
            <button onClick={handleNextMonth} className="p-1 hover:bg-slate-100 rounded-md transition-colors" title="Next Month">
              <ChevronRight className="w-5 h-5 text-slate-500" />
            </button>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-2 mb-2">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
            <div key={d} className="text-center text-xs font-semibold text-slate-400">{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-2">
          {days.map((day, i) => {
            const wknd = isWeekend(day);
            const isFuture = day > new Date();
            const dateStr = format(day, "yyyy-MM-dd");
            const submitted = submissionMap.get(dateStr)?.size || 0;
            const missing = wknd || isFuture ? 0 : Math.max(0, activeUsers.length - submitted);
            const color =
              isFuture ? "bg-slate-100 text-slate-300" :
              wknd ? "bg-slate-100 text-slate-400" :
              submitted === activeUsers.length ? "bg-green-500 text-white" :
              missing <= 3 ? "bg-amber-400 text-white" : "bg-red-500 text-white";

            return (
              <div
                key={i}
                title={`${format(day, "MMM dd")}: ${submitted}/${activeUsers.length} submitted. Click for details.`}
                onClick={() => setSelectedDate(day)}
                className={cn(
                  "h-12 rounded-lg flex flex-col items-center justify-center text-xs cursor-pointer transition-transform hover:scale-105",
                  color,
                  i === 0 && `col-start-${day.getDay() + 1}`
                )}
                style={i === 0 ? { gridColumnStart: day.getDay() + 1 } : {}}
              >
                <span className="font-bold">{format(day, "d")}</span>
                {!wknd && !isFuture && (
                  <span className="text-[9px] opacity-80">{submitted}/{activeUsers.length}</span>
                )}
              </div>
            );
          })}
        </div>
        <div className="flex gap-6 mt-5 justify-center text-xs text-slate-500">
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-green-500"></span> All submitted</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-amber-400"></span> 1–3 missing</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-red-500"></span> 4+ missing</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-slate-100"></span> Weekend</span>
        </div>
      </div>

      {/* Submission Rate Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-sm">
        <table className="w-full text-left text-sm text-slate-600 bg-white">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3 font-semibold">User</th>
              <th className="px-4 py-3 text-center font-semibold">Submitted</th>
              <th className="px-4 py-3 text-center font-semibold">Working Days</th>
              <th className="px-4 py-3 font-semibold">Submission Rate</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {userRates.map((u) => (
              <tr key={u.id} className={cn("hover:bg-slate-50 transition-colors", u.rate < 50 && "bg-red-50/30")}>
                <td className="px-4 py-3 font-semibold text-slate-800">{u.name}</td>
                <td className="px-4 py-3 text-center">{u.submitted}</td>
                <td className="px-4 py-3 text-center">{u.total}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={cn("h-full", u.rate >= 80 ? "bg-green-500" : u.rate >= 50 ? "bg-amber-500" : "bg-red-500")}
                        style={{ width: `${u.rate}%` }}
                      />
                    </div>
                    <span className={cn(
                      "text-sm font-bold w-10",
                      u.rate >= 80 ? "text-green-600" : u.rate >= 50 ? "text-amber-600" : "text-red-600"
                    )}>
                      {u.rate}%
                    </span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Date Details Dialog */}
      <Dialog open={!!selectedDate} onOpenChange={(open) => !open && setSelectedDate(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{selectedDate && format(selectedDate, "EEEE, MMMM do, yyyy")}</DialogTitle>
          </DialogHeader>
          {selectedDate && (() => {
            const dateStr = format(selectedDate, "yyyy-MM-dd");
            const submittedIds = submissionMap.get(dateStr) || new Set();
            const submittedUsers = activeUsers.filter(u => submittedIds.has(u.id));
            const missingUsers = activeUsers.filter(u => !submittedIds.has(u.id));

            return (
              <div className="space-y-6 mt-2 max-h-[60vh] overflow-y-auto pr-2">
                <div>
                  <h4 className="text-sm font-semibold flex items-center gap-2 text-red-600 mb-3">
                    <XCircle className="w-4 h-4" /> Missing ({missingUsers.length})
                  </h4>
                  {missingUsers.length === 0 ? (
                    <p className="text-xs text-slate-500 italic">Everyone submitted!</p>
                  ) : (
                    <ul className="space-y-2">
                      {missingUsers.map(u => (
                        <li key={u.id} className="text-sm px-3 py-2 bg-red-50 text-red-800 rounded-md border border-red-100">{u.name}</li>
                      ))}
                    </ul>
                  )}
                </div>
                
                <div>
                  <h4 className="text-sm font-semibold flex items-center gap-2 text-green-600 mb-3">
                    <CheckCircle2 className="w-4 h-4" /> Submitted ({submittedUsers.length})
                  </h4>
                  {submittedUsers.length === 0 ? (
                    <p className="text-xs text-slate-500 italic">No submissions for this date.</p>
                  ) : (
                    <ul className="space-y-2">
                      {submittedUsers.map(u => (
                        <li key={u.id} className="text-sm px-3 py-2 bg-green-50 text-green-800 rounded-md border border-green-100">{u.name}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>
    </div>
  );
}
