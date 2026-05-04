import { useState } from "react";
import LibrarianLayout from "@/components/layout/librarian-layout";
import { useListStudents, useListBooks, useIssueBook, useGetMyProfile, getListIssuesQueryKey, getListBooksQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { BookPlus } from "lucide-react";

const today = new Date();
const defaultDue = new Date(today);
defaultDue.setDate(defaultDue.getDate() + 14);
const defaultDueStr = defaultDue.toISOString().split("T")[0];

const issueSchema = z.object({
  studentId: z.string().min(1, "Select a student"),
  bookId: z.string().min(1, "Select a book"),
  dueDate: z.string().min(1, "Due date required"),
});

type IssueForm = z.infer<typeof issueSchema>;

export default function IssuePage() {
  const { data: profile } = useGetMyProfile();
  const schoolId = profile?.schoolId ?? "";
  const qc = useQueryClient();
  const issueBook = useIssueBook();

  const { data: students } = useListStudents({ schoolId });
  const { data: books } = useListBooks({ schoolId });
  const [studentSearch, setStudentSearch] = useState("");
  const [bookSearch, setBookSearch] = useState("");

  const filteredStudents = (students ?? []).filter(s =>
    s.name.toLowerCase().includes(studentSearch.toLowerCase()) ||
    s.rollNumber.toLowerCase().includes(studentSearch.toLowerCase())
  );

  const filteredBooks = (books ?? []).filter(b =>
    b.title.toLowerCase().includes(bookSearch.toLowerCase()) ||
    b.author.toLowerCase().includes(bookSearch.toLowerCase())
  ).filter(b => b.availableCopies > 0);

  const form = useForm<IssueForm>({
    resolver: zodResolver(issueSchema),
    defaultValues: {
      studentId: "",
      bookId: "",
      dueDate: defaultDueStr,
    },
  });

  const onSubmit = (values: IssueForm) => {
    issueBook.mutate({ data: { ...values, schoolId } }, {
      onSuccess: () => {
        toast.success("Book issued successfully");
        form.reset({ studentId: "", bookId: "", dueDate: defaultDueStr });
        qc.invalidateQueries({ queryKey: getListIssuesQueryKey({ schoolId }) });
        qc.invalidateQueries({ queryKey: getListBooksQueryKey({ schoolId }) });
      },
      onError: (err: any) => toast.error(err?.message ?? "Failed to issue book"),
    });
  };

  const selectedBook = (books ?? []).find(b => b.id === form.watch("bookId"));
  const selectedStudent = (students ?? []).find(s => s.id === form.watch("studentId"));

  return (
    <LibrarianLayout>
      <div className="p-8 max-w-2xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-foreground">Issue Book</h1>
          <p className="text-sm text-muted-foreground mt-1">Select a student and a book to issue</p>
        </div>

        <Card>
          <CardContent className="p-6">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Search Student</label>
                  <Input
                    placeholder="Search by name or roll number..."
                    value={studentSearch}
                    onChange={e => setStudentSearch(e.target.value)}
                    data-testid="input-search-student"
                  />
                </div>

                <FormField control={form.control} name="studentId" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Student</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-student">
                          <SelectValue placeholder="Select student" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {filteredStudents.map(s => (
                          <SelectItem key={s.id} value={s.id}>
                            {s.name} — {s.rollNumber} ({s.class}-{s.section})
                          </SelectItem>
                        ))}
                        {filteredStudents.length === 0 && (
                          <div className="px-3 py-2 text-sm text-muted-foreground">No students found</div>
                        )}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />

                {selectedStudent && (
                  <div className="rounded-md bg-muted px-4 py-3 text-sm" data-testid="card-selected-student">
                    <span className="font-medium">{selectedStudent.name}</span>
                    <span className="text-muted-foreground ml-2">Class {selectedStudent.class}-{selectedStudent.section} · Roll {selectedStudent.rollNumber}</span>
                  </div>
                )}

                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Search Book</label>
                  <Input
                    placeholder="Search by title or author..."
                    value={bookSearch}
                    onChange={e => setBookSearch(e.target.value)}
                    data-testid="input-search-book"
                  />
                </div>

                <FormField control={form.control} name="bookId" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Book</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-book">
                          <SelectValue placeholder="Select available book" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {filteredBooks.map(b => (
                          <SelectItem key={b.id} value={b.id}>
                            {b.title} — {b.author} ({b.availableCopies} available)
                          </SelectItem>
                        ))}
                        {filteredBooks.length === 0 && (
                          <div className="px-3 py-2 text-sm text-muted-foreground">No available books found</div>
                        )}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />

                {selectedBook && (
                  <div className="rounded-md bg-muted px-4 py-3 text-sm" data-testid="card-selected-book">
                    <span className="font-medium">{selectedBook.title}</span>
                    <span className="text-muted-foreground ml-2">by {selectedBook.author}</span>
                    <span className="ml-2 text-primary">{selectedBook.availableCopies} copies available</span>
                  </div>
                )}

                <FormField control={form.control} name="dueDate" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Due Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} min={today.toISOString().split("T")[0]} data-testid="input-due-date" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                <Button type="submit" className="w-full" disabled={issueBook.isPending} data-testid="button-issue-book">
                  <BookPlus className="h-4 w-4 mr-2" />
                  {issueBook.isPending ? "Issuing..." : "Issue Book"}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </LibrarianLayout>
  );
}
