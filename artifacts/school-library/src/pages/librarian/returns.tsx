import { useState } from "react";
import LibrarianLayout from "@/components/layout/librarian-layout";
import { useListIssues, useReturnBook, useGetMyProfile, getListIssuesQueryKey, getListBooksQueryKey, getGetLibrarianDashboardQueryKey, ListIssuesStatus } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { BookCheck, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

function formatDate(dateStr: string) {
  if (!dateStr) return "—";
  const [y, m, d] = dateStr.split("-");
  return `${d}/${m}/${y}`;
}

function calcFine(dueDate: string): number {
  const today = new Date();
  const due = new Date(dueDate);
  if (today <= due) return 0;
  const diffMs = today.getTime() - due.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24)) * 2;
}

type IssueRecord = {
  id: string; bookId: string; studentId: string; issuedBy: string;
  issueDate: string; dueDate: string; returnDate: string | null;
  fineAmount: number; status: string;
  bookTitle: string; bookAuthor: string;
  studentName: string; studentRollNumber: string; studentClass: string; studentSection: string;
};

function ReturnDialog({ record, onClose }: { record: IssueRecord; onClose: () => void }) {
  const qc = useQueryClient();
  const returnBook = useReturnBook();
  const { data: profile } = useGetMyProfile();
  const schoolId = profile?.schoolId ?? "";
  const fine = calcFine(record.dueDate);
  const isOverdue = fine > 0;

  const handleReturn = () => {
    returnBook.mutate({ id: record.id }, {
      onSuccess: (result) => {
        toast.success(`Book returned${result.fineAmount > 0 ? ` — Fine: ₹${result.fineAmount.toFixed(2)}` : ""}`);
        qc.invalidateQueries({ queryKey: getListIssuesQueryKey({ schoolId, status: "issued" }) });
        qc.invalidateQueries({ queryKey: getListBooksQueryKey({ schoolId }) });
        qc.invalidateQueries({ queryKey: getGetLibrarianDashboardQueryKey() });
        onClose();
      },
      onError: () => toast.error("Failed to process return"),
    });
  };

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Return Book</DialogTitle>
          <DialogDescription>Confirm book return details below</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="rounded-md bg-muted p-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Book</span>
              <span className="font-medium text-right max-w-[60%]">{record.bookTitle}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Student</span>
              <span className="font-medium">{record.studentName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Issue Date</span>
              <span>{formatDate(record.issueDate)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Due Date</span>
              <span className={isOverdue ? "text-destructive font-medium" : ""}>{formatDate(record.dueDate)}</span>
            </div>
          </div>
          {isOverdue && (
            <div className="rounded-md border border-destructive/40 bg-destructive/5 p-4 flex items-start gap-3" data-testid="card-fine-amount">
              <AlertTriangle className="h-4 w-4 text-destructive mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-semibold text-destructive">Overdue Fine</p>
                <p className="text-sm text-muted-foreground mt-0.5">₹{fine.toFixed(2)} (₹2/day × {Math.ceil(fine / 2)} days)</p>
              </div>
            </div>
          )}
          {!isOverdue && (
            <div className="rounded-md border border-border bg-muted/30 p-3 text-sm text-muted-foreground text-center">
              Returned on time — no fine applicable
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleReturn} disabled={returnBook.isPending} data-testid="button-confirm-return">
            <BookCheck className="h-4 w-4 mr-2" />
            {returnBook.isPending ? "Processing..." : "Confirm Return"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function ReturnsPage() {
  const { data: profile } = useGetMyProfile();
  const schoolId = profile?.schoolId ?? "";
  const [status, setStatus] = useState<ListIssuesStatus>(ListIssuesStatus.issued);
  const [search, setSearch] = useState("");
  const { data: issues, isLoading } = useListIssues({ schoolId, status });
  const [returning, setReturning] = useState<IssueRecord | null>(null);

  const filtered = (issues ?? []).filter(r =>
    r.studentName.toLowerCase().includes(search.toLowerCase()) ||
    r.bookTitle.toLowerCase().includes(search.toLowerCase()) ||
    r.studentRollNumber.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <LibrarianLayout>
      <div className="p-8 max-w-6xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Returns</h1>
          <p className="text-sm text-muted-foreground mt-1">Process book returns and view issue history</p>
        </div>

        <div className="flex gap-3 flex-wrap">
          <Input
            placeholder="Search by student, book, or roll number..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="max-w-sm"
            data-testid="input-search-returns"
          />
          <Select value={status} onValueChange={(v) => setStatus(v as ListIssuesStatus)}>
            <SelectTrigger className="w-36" data-testid="select-status-filter">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ListIssuesStatus.issued}>Issued</SelectItem>
              <SelectItem value={ListIssuesStatus.overdue}>Overdue</SelectItem>
              <SelectItem value={ListIssuesStatus.returned}>Returned</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6 space-y-3">{Array.from({length:5}).map((_,i)=><Skeleton key={i} className="h-11 w-full"/>)}</div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-muted-foreground">
                    <th className="text-left px-5 py-3 font-medium">Student</th>
                    <th className="text-left px-5 py-3 font-medium">Book</th>
                    <th className="text-left px-5 py-3 font-medium">Issue Date</th>
                    <th className="text-left px-5 py-3 font-medium">Due Date</th>
                    <th className="text-left px-5 py-3 font-medium">Status</th>
                    <th className="text-right px-5 py-3 font-medium">Fine (₹)</th>
                    {status !== "returned" && <th className="text-right px-5 py-3 font-medium">Action</th>}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(record => (
                    <tr key={record.id} className="border-b border-border/50 last:border-0 hover:bg-muted/30" data-testid={`row-issue-${record.id}`}>
                      <td className="px-5 py-3">
                        <span className="font-medium">{record.studentName}</span>
                        <span className="text-xs text-muted-foreground ml-1">{record.studentClass}-{record.studentSection}</span>
                      </td>
                      <td className="px-5 py-3 text-muted-foreground">{record.bookTitle}</td>
                      <td className="px-5 py-3 text-muted-foreground">{formatDate(record.issueDate)}</td>
                      <td className="px-5 py-3">
                        <span className={record.status === "overdue" ? "text-destructive font-medium" : "text-muted-foreground"}>
                          {formatDate(record.dueDate)}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        {record.status === "issued" && <Badge variant="secondary">Issued</Badge>}
                        {record.status === "overdue" && <Badge variant="destructive">Overdue</Badge>}
                        {record.status === "returned" && <Badge variant="outline">Returned</Badge>}
                      </td>
                      <td className="px-5 py-3 text-right">
                        {record.fineAmount > 0 ? <span className="text-destructive font-medium">₹{record.fineAmount.toFixed(2)}</span> : <span className="text-muted-foreground">—</span>}
                      </td>
                      {status !== "returned" && (
                        <td className="px-5 py-3 text-right">
                          <Button size="sm" onClick={() => setReturning(record as IssueRecord)} data-testid={`button-return-${record.id}`}>
                            <BookCheck className="h-3.5 w-3.5 mr-1" /> Return
                          </Button>
                        </td>
                      )}
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr><td colSpan={status !== "returned" ? 7 : 6} className="px-5 py-10 text-center text-muted-foreground">No records found</td></tr>
                  )}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      </div>

      {returning && <ReturnDialog record={returning} onClose={() => setReturning(null)} />}
    </LibrarianLayout>
  );
}
