import { useState, useMemo } from "react";
import useAuthStore from "@/store/authStore";
import { useMyTasks } from "@/hooks/useTasks";
import { calculateUserScore } from "@/utils/scoring";
import { updateProfile } from "firebase/auth";
import { doc, updateDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { useToast } from "@/hooks/useToast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, User, Trophy } from "lucide-react";
import { format } from "date-fns";

export default function Profile() {
  const { user } = useAuthStore();
  const { tasks } = useMyTasks(user?.uid);
  const { toast } = useToast();
  const [name, setName] = useState(user?.name || "");
  const [saving, setSaving] = useState(false);

  const scoreData = useMemo(() => {
    // Mock updates for scoring in profile if hook not available, but logic should handle it
    const updates = [];
    return calculateUserScore(tasks, updates);
  }, [tasks]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      if (auth.currentUser) {
        await updateProfile(auth.currentUser, { displayName: name });
      }
      if (user?.uid) {
        await updateDoc(doc(db, "users", user.uid), { name });
      }
      toast({ title: "Profile updated successfully" });
    } catch (error) {
      toast({ title: "Error updating profile", description: error.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-8">
        <h2 className="text-2xl font-semibold text-slate-800">My Profile</h2>
        <p className="mt-1 text-sm text-muted-foreground">Manage your personal information and view performance.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-1 space-y-6">
          <div className="bg-white rounded-lg border shadow-sm p-6 text-center">
            <div className="mx-auto w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center mb-4">
              <User className="w-12 h-12 text-primary" />
            </div>
            <h3 className="font-semibold text-lg">{user?.name}</h3>
            <p className="text-sm text-slate-500 capitalize">{user?.role}</p>
          </div>

          <form onSubmit={handleSave} className="bg-white rounded-lg border shadow-sm p-6 space-y-4">
            <h4 className="font-medium border-b pb-2">Update Information</h4>
            <div className="space-y-2">
              <Label>Display Name</Label>
              <Input value={name} onChange={e => setName(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label>Email (Read-only)</Label>
              <Input value={user?.email} disabled />
            </div>
            <Button type="submit" disabled={saving} className="w-full">
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </form>
        </div>

        <div className="md:col-span-2 space-y-6">
          <div className="bg-white rounded-lg border shadow-sm p-6">
            <h4 className="font-medium border-b pb-2 mb-4 flex items-center">
              <Trophy className="mr-2 h-5 w-5 text-amber-500" /> Performance Score
            </h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 bg-slate-50 rounded-lg text-center">
                <p className="text-sm text-slate-500 mb-1">Total Score</p>
                <p className="text-3xl font-bold text-blue-600">{scoreData.score}</p>
              </div>
              <div className="p-4 bg-slate-50 rounded-lg text-center">
                <p className="text-sm text-slate-500 mb-1">Grade</p>
                <p className="text-3xl font-bold text-green-600">{scoreData.grade}</p>
              </div>
              <div className="p-4 bg-slate-50 rounded-lg text-center">
                <p className="text-sm text-slate-500 mb-1">Completion</p>
                <p className="text-xl font-semibold">{scoreData.breakdown.completion}/50</p>
              </div>
              <div className="p-4 bg-slate-50 rounded-lg text-center">
                <p className="text-sm text-slate-500 mb-1">Timeliness</p>
                <p className="text-xl font-semibold">{scoreData.breakdown.timeliness}/30</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg border shadow-sm p-6">
            <h4 className="font-medium border-b pb-2 mb-4">Task History</h4>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="p-3 font-medium">Task</th>
                    <th className="p-3 font-medium">Status</th>
                    <th className="p-3 font-medium">PDC</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {tasks.slice(0, 5).map(t => (
                    <tr key={t.id}>
                      <td className="p-3 font-medium">{t.title}</td>
                      <td className="p-3">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${t.status === 'Done' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-700'}`}>
                          {t.status}
                        </span>
                      </td>
                      <td className="p-3 text-slate-500">
                        {t.pdc?.toDate ? format(t.pdc.toDate(), 'PP') : '-'}
                      </td>
                    </tr>
                  ))}
                  {tasks.length === 0 && (
                    <tr>
                      <td colSpan="3" className="p-6 text-center text-slate-500">No tasks yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
