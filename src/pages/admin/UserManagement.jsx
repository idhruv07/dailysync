import { useState } from "react";
import { useAllUsers } from "@/hooks/useUsers";
import { getFunctions, httpsCallable } from "firebase/functions";
import { getAuth, sendPasswordResetEmail } from "firebase/auth";
import { doc, updateDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useToast } from "@/hooks/useToast";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { format } from "date-fns";
import { Loader2, UserPlus, Ban, Mail, CheckCircle2 } from "lucide-react";
import { Link } from "react-router-dom";

export default function UserManagement() {
  const { users, loading } = useAllUsers(true);
  const { toast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState({ name: "", email: "", username: "", role: "user" });
  const [submitting, setSubmitting] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  const handleAddUser = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const functions = getFunctions();
      const createUserFn = httpsCallable(functions, "createUser");
      await createUserFn(formData);
      toast({ title: "User created successfully" });
      setModalOpen(false);
      setFormData({ name: "", email: "", username: "", role: "user" });
    } catch (error) {
      toast({ title: "Failed to create user", description: error.message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (user) => {
    const newActive = !user.active;
    const action = newActive ? "activate" : "deactivate";
    if (!confirm(`Are you sure you want to ${action} ${user.name}?`)) return;

    setTogglingId(user.id);
    try {
      // Try Cloud Function first (also disables Firebase Auth)
      const functions = getFunctions();
      const fn = httpsCallable(functions, newActive ? "activateUser" : "deactivateUser");
      await fn({ uid: user.id });
    } catch {
      // Cloud Function not deployed / failed — fall back to Firestore direct update
      try {
        await updateDoc(doc(db, "users", user.id), {
          active: newActive,
          updatedAt: serverTimestamp(),
        });
      } catch (fsErr) {
        toast({ title: `Failed to ${action} user`, description: fsErr.message, variant: "destructive" });
        setTogglingId(null);
        return;
      }
    }
    toast({ title: `User ${newActive ? "activated" : "deactivated"} successfully` });
    setTogglingId(null);
  };

  const handleResetPassword = async (email) => {
    try {
      const auth = getAuth();
      await sendPasswordResetEmail(auth, email);
      toast({ title: "Password reset email sent" });
    } catch (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-slate-800">User Management</h2>
          <p className="mt-1 text-sm text-muted-foreground">Manage user accounts and roles.</p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <UserPlus className="mr-2 h-4 w-4" /> Add User
        </Button>
      </div>

      <div className="rounded-lg border bg-white shadow-sm overflow-x-auto">
        <div className="min-w-[800px]">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-medium sticky left-0 bg-slate-50 z-10">Name</th>
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Joined</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y text-slate-700">
              {loading ? (
                Array(5).fill(0).map((_, i) => (
                  <tr key={i}>
                    <td className="px-4 py-3 sticky left-0 bg-white"><Skeleton className="h-5 w-32" /></td>
                    <td className="px-4 py-3"><Skeleton className="h-5 w-40" /></td>
                    <td className="px-4 py-3"><Skeleton className="h-5 w-16" /></td>
                    <td className="px-4 py-3"><Skeleton className="h-5 w-16" /></td>
                    <td className="px-4 py-3"><Skeleton className="h-5 w-24" /></td>
                    <td className="px-4 py-3"><Skeleton className="h-5 w-24 ml-auto" /></td>
                  </tr>
                ))
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan="6" className="p-8 text-center text-slate-500">
                    <div className="flex flex-col items-center justify-center text-slate-400">
                      <UserPlus className="h-12 w-12 mb-4 opacity-50" />
                      <p>No users found.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 sticky left-0 bg-white font-medium">
                      <Link to={`/admin/users/${u.id}`} className="hover:text-primary hover:underline">{u.name}</Link>
                    </td>
                    <td className="px-4 py-3 text-slate-500">{u.email}</td>
                    <td className="px-4 py-3 capitalize">{u.role}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${u.active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {u.active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-500">
                      {u.createdAt?.toDate ? format(u.createdAt.toDate(), "PP") : "N/A"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" size="sm" onClick={() => handleResetPassword(u.email)}>
                          <Mail className="h-4 w-4 mr-1" /> Reset Pwd
                        </Button>
                        {u.active ? (
                          <Button
                            variant="destructive"
                            size="sm"
                            disabled={togglingId === u.id}
                            onClick={() => handleToggleActive(u)}
                          >
                            {togglingId === u.id
                              ? <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                              : <Ban className="h-4 w-4 mr-1" />}
                            Deactivate
                          </Button>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            className="border-green-500 text-green-600 hover:bg-green-50"
                            disabled={togglingId === u.id}
                            onClick={() => handleToggleActive(u)}
                          >
                            {togglingId === u.id
                              ? <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                              : <CheckCircle2 className="h-4 w-4 mr-1" />}
                            Activate
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New User</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddUser} className="space-y-4">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input type="email" required value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
            </div>
            <div className="space-y-2">
              <Label>Username</Label>
              <Input required value={formData.username} onChange={e => setFormData({...formData, username: e.target.value})} />
            </div>
            <div className="space-y-2">
              <Label>Role</Label>
              <select required className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})}>
                <option value="user">User</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={submitting}>
                {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create User
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
