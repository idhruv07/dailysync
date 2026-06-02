// src/components/PDCCheckModal.jsx
import { useState } from "react";
import { format } from "date-fns";
import {
  isPDCDue,
  markPDCDone,
  markPDCMissed,
  extendPDC,
  saveDelayReason,
} from "@/utils/pdcChecker";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import {
  CalendarIcon,
  CheckCircle2,
  XCircle,
  CalendarPlus,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * PDC Check Modal.
 * Triggered on dashboard load if any task has a PDC due today.
 *
 * Flow:
 *   - Shows each due task one at a time.
 *   - User picks: Done / Not Done / Need Extension.
 *   - "Done" → markPDCDone
 *   - "Not Done" → ask for delay reason → markPDCMissed + saveDelayReason
 *   - "Need Extension" → pick new PDC date → extendPDC
 *
 * @param {{ tasks: object[], onComplete: () => void }} props
 */
export default function PDCCheckModal({ tasks, onComplete }) {
  // Filter to only tasks with PDC due today
  const dueTasks = tasks.filter(isPDCDue);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [step, setStep] = useState("ask"); // "ask" | "delay-reason" | "extend"
  const [delayReason, setDelayReason] = useState("");
  const [newPdcDate, setNewPdcDate] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  if (dueTasks.length === 0) return null;

  const task = dueTasks[currentIndex];
  const isLast = currentIndex >= dueTasks.length - 1;
  const open = currentIndex < dueTasks.length;

  function advance() {
    setStep("ask");
    setDelayReason("");
    setNewPdcDate(null);
    if (isLast) {
      onComplete?.();
    } else {
      setCurrentIndex((i) => i + 1);
    }
  }

  async function handleDone() {
    setSubmitting(true);
    try {
      await markPDCDone(task.id);
      advance();
    } catch {
      // Toast handled upstream
    } finally {
      setSubmitting(false);
    }
  }

  function handleNotDone() {
    setStep("delay-reason");
  }

  function handleNeedExtension() {
    setStep("extend");
  }

  async function handleDelaySubmit() {
    setSubmitting(true);
    try {
      await markPDCMissed(task.id);
      if (delayReason.trim()) {
        await saveDelayReason(task.id, delayReason.trim());
      }
      advance();
    } catch {
      // handled
    } finally {
      setSubmitting(false);
    }
  }

  async function handleExtendSubmit() {
    if (!newPdcDate) return;
    setSubmitting(true);
    try {
      await extendPDC(task.id, newPdcDate);
      advance();
    } catch {
      // handled
    } finally {
      setSubmitting(false);
    }
  }

  const pdcDateStr = task.pdc?.toDate
    ? format(task.pdc.toDate(), "PPP")
    : "today";

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent className="sm:max-w-md" onPointerDownOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-amber-50">
            <AlertTriangle className="h-6 w-6 text-amber-500" />
          </div>
          <DialogTitle className="text-center">PDC Check</DialogTitle>
          <DialogDescription className="text-center">
            Task {currentIndex + 1} of {dueTasks.length}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Task info */}
          <div className="rounded-lg border bg-slate-50 p-4">
            <p className="text-sm font-semibold text-slate-800">{task.title}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Project: {task.projectName}
              {task.module && ` · Module: ${task.module}`}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              PDC: {pdcDateStr} · Status: {task.status}
            </p>
          </div>

          {/* ── Step: Ask ───────────────────────────────── */}
          {step === "ask" && (
            <div className="space-y-2">
              <p className="text-center text-sm font-medium text-slate-700">
                Is this task completed?
              </p>
              <div className="grid grid-cols-3 gap-2">
                <Button
                  id="pdc-yes"
                  variant="outline"
                  className="flex-col gap-1 py-4 hover:border-green-300 hover:bg-green-50"
                  onClick={handleDone}
                  disabled={submitting}
                >
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                  <span className="text-xs">Yes</span>
                </Button>
                <Button
                  id="pdc-no"
                  variant="outline"
                  className="flex-col gap-1 py-4 hover:border-red-300 hover:bg-red-50"
                  onClick={handleNotDone}
                  disabled={submitting}
                >
                  <XCircle className="h-5 w-5 text-red-500" />
                  <span className="text-xs">No</span>
                </Button>
                <Button
                  id="pdc-extend"
                  variant="outline"
                  className="flex-col gap-1 py-4 hover:border-blue-300 hover:bg-blue-50"
                  onClick={handleNeedExtension}
                  disabled={submitting}
                >
                  <CalendarPlus className="h-5 w-5 text-blue-600" />
                  <span className="text-xs">Extend</span>
                </Button>
              </div>
            </div>
          )}

          {/* ── Step: Delay Reason ──────────────────────── */}
          {step === "delay-reason" && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="delay-reason">
                  Why was this task delayed?
                </Label>
                <Textarea
                  id="delay-reason"
                  placeholder="Describe the reason for the delay…"
                  rows={3}
                  value={delayReason}
                  onChange={(e) => setDelayReason(e.target.value)}
                />
              </div>
              <DialogFooter>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setStep("ask")}
                  disabled={submitting}
                >
                  Back
                </Button>
                <Button
                  id="delay-submit"
                  size="sm"
                  variant="destructive"
                  onClick={handleDelaySubmit}
                  disabled={submitting}
                >
                  {submitting ? (
                    <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                  ) : null}
                  Mark Delayed
                </Button>
              </DialogFooter>
            </div>
          )}

          {/* ── Step: Extend PDC ───────────────────────── */}
          {step === "extend" && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label>New PDC Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      id="new-pdc-date"
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !newPdcDate && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {newPdcDate
                        ? format(newPdcDate, "PPP")
                        : "Pick new PDC date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={newPdcDate}
                      onSelect={setNewPdcDate}
                      disabled={(date) => date <= new Date()}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>
              <DialogFooter>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setStep("ask")}
                  disabled={submitting}
                >
                  Back
                </Button>
                <Button
                  id="extend-submit"
                  size="sm"
                  onClick={handleExtendSubmit}
                  disabled={submitting || !newPdcDate}
                >
                  {submitting ? (
                    <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                  ) : null}
                  Extend PDC
                </Button>
              </DialogFooter>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
