import { useClerk } from "@clerk/react";
import { Button } from "@/components/ui/button";
import { BookOpen, Users, BarChart3, Shield, Clock, Star, CheckCircle, Library } from "lucide-react";

const features = [
  { icon: BookOpen, label: "Book Management", desc: "Track every book — issue, return, and availability at a glance.", color: "bg-blue-500/10 text-blue-600" },
  { icon: Users, label: "Student Records", desc: "Manage student profiles and full borrowing history.", color: "bg-green-500/10 text-green-600" },
  { icon: BarChart3, label: "Reports & Fines", desc: "Auto-calculate ₹2/day overdue fines and export reports.", color: "bg-orange-500/10 text-orange-600" },
  { icon: Shield, label: "Role-Based Access", desc: "Super Admin and Librarian roles with separate dashboards.", color: "bg-purple-500/10 text-purple-600" },
];

const stats = [
  { value: "5000+", label: "Books Managed" },
  { value: "1200+", label: "Active Students" },
  { value: "99.9%", label: "Uptime" },
  { value: "₹2/day", label: "Fine Rate" },
];

const highlights = [
  "Instant book search & availability check",
  "Automated overdue fine calculations",
  "Detailed borrowing history per student",
  "Export reports to PDF & Excel",
];

export default function Home() {
  const { openSignIn } = useClerk();
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background">

      {/* Top nav bar */}
      <header className="flex items-center gap-3 px-6 py-4 border-b border-border bg-background/80 backdrop-blur-sm sticky top-0 z-20">
        <img src={`${base}/logo.svg`} alt="Logo" className="h-8 w-8" />
        <span className="font-bold text-foreground text-base">School Library</span>
        <span className="ml-auto text-xs text-muted-foreground hidden sm:block">Admin Portal</span>
      </header>

      {/* Hero section */}
      <section className="relative overflow-hidden bg-primary text-primary-foreground py-16 px-6 text-center">
        <div
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 50%, white 1px, transparent 1px), radial-gradient(circle at 80% 20%, white 1px, transparent 1px), radial-gradient(circle at 60% 80%, white 1px, transparent 1px)",
            backgroundSize: "60px 60px, 80px 80px, 50px 50px",
          }}
        />
        <div className="relative z-10 max-w-2xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 bg-white/15 rounded-full px-4 py-1.5 text-sm font-medium mb-2">
            <Library className="h-4 w-4" />
            School Library Management System
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold leading-tight">
            Your Library, Organised & Effortless
          </h1>
          <p className="text-primary-foreground/75 text-base leading-relaxed max-w-xl mx-auto">
            A modern, all-in-one platform designed for school librarians and administrators to manage books, students, and records with ease.
          </p>
          <div className="pt-2">
            <Button
              size="lg"
              className="bg-white text-primary hover:bg-white/90 font-semibold h-12 px-8 text-base shadow-lg"
              onClick={() => openSignIn({ afterSignInUrl: "/" })}
            >
              Sign In to Dashboard
            </Button>
            <p className="mt-3 text-xs text-primary-foreground/60">
              Access is restricted to authorised staff only.
            </p>
          </div>
        </div>
      </section>

      {/* Stats bar */}
      <section className="border-b border-border bg-muted/40">
        <div className="max-w-4xl mx-auto grid grid-cols-2 sm:grid-cols-4 divide-x divide-border">
          {stats.map(({ value, label }) => (
            <div key={label} className="flex flex-col items-center py-6 px-4 text-center">
              <span className="text-2xl font-extrabold text-primary">{value}</span>
              <span className="text-xs text-muted-foreground mt-1">{label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* About the App */}
      <section className="py-14 px-6 max-w-4xl mx-auto w-full">
        <div className="text-center mb-10">
          <h2 className="text-2xl font-bold text-foreground">About This System</h2>
          <p className="text-muted-foreground text-sm mt-2 max-w-lg mx-auto">
            Built specifically for school environments, this platform brings modern library management to every institution — no technical knowledge required.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 gap-5">
          {features.map(({ icon: Icon, label, desc, color }) => (
            <div key={label} className="flex gap-4 p-5 rounded-2xl border border-border bg-card hover:shadow-md transition-shadow">
              <div className={`h-10 w-10 rounded-xl flex items-center justify-center flex-shrink-0 ${color}`}>
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground text-sm">{label}</h3>
                <p className="text-muted-foreground text-xs mt-1 leading-relaxed">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* About the Library + highlights */}
      <section className="py-14 px-6 bg-muted/30 border-y border-border">
        <div className="max-w-4xl mx-auto grid sm:grid-cols-2 gap-10 items-center">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary">
              <Star className="h-3.5 w-3.5" />
              Why Choose This System
            </div>
            <h2 className="text-2xl font-bold text-foreground leading-snug">
              Everything a school library needs, in one place
            </h2>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Designed with simplicity in mind, this system eliminates manual record-keeping and reduces errors. From issuing books to tracking fines, every workflow is streamlined for speed and accuracy.
            </p>
            <ul className="space-y-2.5 mt-4">
              {highlights.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-foreground">
                  <CheckCircle className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[
              { icon: BookOpen, title: "Book Catalogue", sub: "Add, edit, and search your full collection instantly." },
              { icon: Clock, title: "Due Date Alerts", sub: "Never miss a return date with smart reminders." },
              { icon: Users, title: "Student Profiles", sub: "Complete borrowing history for every student." },
              { icon: BarChart3, title: "Analytics", sub: "Insights on popular books and borrowing trends." },
            ].map(({ icon: Icon, title, sub }) => (
              <div key={title} className="bg-card border border-border rounded-2xl p-4 space-y-2 hover:shadow-md transition-shadow">
                <Icon className="h-6 w-6 text-primary" />
                <h4 className="font-semibold text-sm text-foreground">{title}</h4>
                <p className="text-xs text-muted-foreground leading-relaxed">{sub}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Sign in CTA */}
      <section className="py-14 px-6 text-center">
        <div className="max-w-md mx-auto space-y-5">
          <h2 className="text-2xl font-bold text-foreground">Ready to get started?</h2>
          <p className="text-muted-foreground text-sm">
            Sign in with your administrator credentials to access the full dashboard.
          </p>
          <Button
            size="lg"
            className="w-full text-base font-semibold h-12"
            onClick={() => openSignIn({ afterSignInUrl: "/" })}
          >
            Sign In to Dashboard
          </Button>
          <p className="text-xs text-muted-foreground">
            Access is restricted to authorised staff only.<br />
            Contact your administrator if you need an account.
          </p>
        </div>
      </section>

      <footer className="text-center py-5 text-xs text-muted-foreground border-t border-border bg-muted/30">
        School Library Management System &mdash; Admin Portal &mdash; © {new Date().getFullYear()}
      </footer>
    </div>
  );
}
