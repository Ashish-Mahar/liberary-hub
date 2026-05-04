import { useClerk } from "@clerk/react";
import { Button } from "@/components/ui/button";
import { BookOpen, Users, BarChart3, Shield } from "lucide-react";

const features = [
  { icon: BookOpen, label: "Book Management", desc: "Track every book — issue, return, and availability at a glance." },
  { icon: Users, label: "Student Records", desc: "Manage student profiles and full borrowing history." },
  { icon: BarChart3, label: "Reports & Fines", desc: "Auto-calculate ₹2/day overdue fines and export reports." },
  { icon: Shield, label: "Role-Based Access", desc: "Super Admin and Librarian roles with separate dashboards." },
];

export default function Home() {
  const { openSignIn } = useClerk();
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background">
      <div className="flex flex-1 flex-col lg:flex-row">
        <div className="hidden lg:flex lg:w-1/2 bg-primary flex-col items-center justify-center p-12 relative overflow-hidden">
          <div className="absolute inset-0 opacity-10"
            style={{
              backgroundImage: "radial-gradient(circle at 20% 50%, white 1px, transparent 1px), radial-gradient(circle at 80% 20%, white 1px, transparent 1px), radial-gradient(circle at 60% 80%, white 1px, transparent 1px)",
              backgroundSize: "60px 60px, 80px 80px, 50px 50px",
            }}
          />
          <div className="relative z-10 text-primary-foreground text-center space-y-8 max-w-md">
            <img src={`${base}/logo.svg`} alt="Logo" className="h-20 w-20 mx-auto opacity-90" />
            <div>
              <h1 className="text-4xl font-bold leading-tight">School Library Management System</h1>
              <p className="mt-4 text-primary-foreground/75 text-lg leading-relaxed">
                A powerful, precise tool built for school librarians and administrators.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4 text-left mt-8">
              {features.map(({ icon: Icon, label, desc }) => (
                <div key={label} className="bg-white/10 rounded-xl p-4 space-y-1">
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4 text-primary-foreground/80" />
                    <span className="font-semibold text-sm">{label}</span>
                  </div>
                  <p className="text-xs text-primary-foreground/60 leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 lg:px-16">
          <div className="w-full max-w-sm space-y-8">
            <div className="flex flex-col items-center text-center space-y-3 lg:hidden">
              <img src={`${base}/logo.svg`} alt="Logo" className="h-14 w-14" />
              <h1 className="text-2xl font-bold text-foreground">School Library Management</h1>
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-foreground hidden lg:block">Welcome back</h2>
              <p className="text-muted-foreground text-sm">
                Sign in with your administrator credentials to access the dashboard.
              </p>
            </div>

            <div className="space-y-4">
              <Button
                size="lg"
                className="w-full text-base font-semibold h-12"
                onClick={() => openSignIn({ afterSignInUrl: "/" })}
              >
                Sign In to Dashboard
              </Button>
              <p className="text-center text-xs text-muted-foreground">
                Access is restricted to authorised staff only.
                <br />Contact your administrator if you need an account.
              </p>
            </div>

            <div className="border-t border-border pt-6 grid grid-cols-3 gap-4 text-center lg:hidden">
              {features.slice(0, 3).map(({ icon: Icon, label }) => (
                <div key={label} className="flex flex-col items-center gap-1.5">
                  <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center">
                    <Icon className="h-4 w-4 text-primary" />
                  </div>
                  <span className="text-xs text-muted-foreground font-medium leading-tight">{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <footer className="text-center py-4 text-xs text-muted-foreground border-t border-border">
        School Library Management System &mdash; Admin Portal
      </footer>
    </div>
  );
}
