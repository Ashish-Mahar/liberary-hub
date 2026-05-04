import { useState } from "react";
import SuperAdminLayout from "@/components/layout/super-admin-layout";
import { useListProfiles, useUpdateProfile, useDeleteProfile, useListSchools, getListProfilesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Pencil, Trash2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

const updateSchema = z.object({
  role: z.enum(["super_admin", "librarian_head"]),
  fullName: z.string().min(2, "Name required"),
  phone: z.string().min(5, "Phone required"),
  email: z.string().email("Valid email required"),
  schoolId: z.string().optional(),
});

type UpdateForm = z.infer<typeof updateSchema>;
type Profile = { id: string; clerkUserId: string; role: string; schoolId?: string | null; fullName: string; phone: string; email: string; schoolName?: string };

function EditProfileDialog({ profile, onClose }: { profile: Profile; onClose: () => void }) {
  const qc = useQueryClient();
  const update = useUpdateProfile();
  const { data: schools } = useListSchools();

  const form = useForm<UpdateForm>({
    resolver: zodResolver(updateSchema),
    defaultValues: {
      role: profile.role as "super_admin" | "librarian_head",
      fullName: profile.fullName,
      phone: profile.phone,
      email: profile.email,
      schoolId: profile.schoolId ?? undefined,
    },
  });

  const onSubmit = (values: UpdateForm) => {
    update.mutate({ id: profile.id, data: values }, {
      onSuccess: () => {
        toast.success("Profile updated");
        qc.invalidateQueries({ queryKey: getListProfilesQueryKey() });
        onClose();
      },
      onError: () => toast.error("Failed to update profile"),
    });
  };

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Librarian</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-2">
            <FormField control={form.control} name="fullName" render={({ field }) => (
              <FormItem>
                <FormLabel>Full Name</FormLabel>
                <FormControl><Input {...field} data-testid="input-librarian-name" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="email" render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl><Input type="email" {...field} data-testid="input-librarian-email" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="phone" render={({ field }) => (
              <FormItem>
                <FormLabel>Phone</FormLabel>
                <FormControl><Input {...field} data-testid="input-librarian-phone" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            {profile.role === "librarian_head" && (
              <FormField control={form.control} name="schoolId" render={({ field }) => (
                <FormItem>
                  <FormLabel>Assigned School</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger><SelectValue placeholder="Select school" /></SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {(schools ?? []).map(s => (
                        <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
              <Button type="submit" disabled={update.isPending} data-testid="button-save-librarian">
                {update.isPending ? "Saving..." : "Save"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

export default function LibrariansPage() {
  const { data: profiles, isLoading } = useListProfiles();
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Profile | null>(null);
  const [deleting, setDeleting] = useState<Profile | null>(null);
  const qc = useQueryClient();
  const deleteProfile = useDeleteProfile();

  const filtered = (profiles ?? []).filter(p =>
    p.fullName.toLowerCase().includes(search.toLowerCase()) ||
    p.email.toLowerCase().includes(search.toLowerCase()) ||
    (p.schoolName ?? "").toLowerCase().includes(search.toLowerCase())
  );

  const handleDelete = () => {
    if (!deleting) return;
    deleteProfile.mutate({ id: deleting.id }, {
      onSuccess: () => {
        toast.success("Profile deleted");
        qc.invalidateQueries({ queryKey: getListProfilesQueryKey() });
        setDeleting(null);
      },
      onError: () => toast.error("Failed to delete profile"),
    });
  };

  return (
    <SuperAdminLayout>
      <div className="p-8 max-w-5xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Librarians</h1>
          <p className="text-sm text-muted-foreground mt-1">All registered admin users in the system</p>
        </div>

        <Input
          placeholder="Search by name, email, or school..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="max-w-sm"
          data-testid="input-search-librarians"
        />

        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6 space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-muted-foreground">
                    <th className="text-left px-6 py-3 font-medium">Name</th>
                    <th className="text-left px-6 py-3 font-medium">Email</th>
                    <th className="text-left px-6 py-3 font-medium">Phone</th>
                    <th className="text-left px-6 py-3 font-medium">Role</th>
                    <th className="text-left px-6 py-3 font-medium">School</th>
                    <th className="text-right px-6 py-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((profile) => (
                    <tr key={profile.id} className="border-b border-border/50 last:border-0 hover:bg-muted/30" data-testid={`row-librarian-${profile.id}`}>
                      <td className="px-6 py-3 font-medium">{profile.fullName}</td>
                      <td className="px-6 py-3 text-muted-foreground">{profile.email}</td>
                      <td className="px-6 py-3 text-muted-foreground">{profile.phone}</td>
                      <td className="px-6 py-3">
                        <Badge variant={profile.role === "super_admin" ? "default" : "secondary"}>
                          {profile.role === "super_admin" ? "Super Admin" : "Librarian"}
                        </Badge>
                      </td>
                      <td className="px-6 py-3 text-muted-foreground">{profile.schoolName ?? "—"}</td>
                      <td className="px-6 py-3 flex items-center justify-end gap-2">
                        <Button size="sm" variant="ghost" onClick={() => setEditing(profile as Profile)} data-testid={`button-edit-librarian-${profile.id}`}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => setDeleting(profile as Profile)} data-testid={`button-delete-librarian-${profile.id}`}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr><td colSpan={6} className="px-6 py-10 text-center text-muted-foreground">No profiles found</td></tr>
                  )}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      </div>

      {editing && <EditProfileDialog profile={editing} onClose={() => setEditing(null)} />}

      <AlertDialog open={!!deleting} onOpenChange={(v) => !v && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Profile</AlertDialogTitle>
            <AlertDialogDescription>
              Remove <strong>{deleting?.fullName}</strong> from the system? They will lose access.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground" data-testid="button-confirm-delete-librarian">
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SuperAdminLayout>
  );
}
