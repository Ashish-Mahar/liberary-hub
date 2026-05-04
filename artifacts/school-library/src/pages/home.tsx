import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-background px-4">
      <div className="max-w-3xl text-center space-y-8">
        <div className="flex justify-center mb-8">
          <img src={`${import.meta.env.BASE_URL.replace(/\/$/, "")}/logo.svg`} alt="Logo" className="h-20 w-20" />
        </div>
        <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-foreground">
          School Library Management System
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          A precise, professional library management tool used daily by school librarians and super admins.
        </p>
        <div className="flex justify-center gap-4 pt-4">
          <Link href="/sign-in">
            <Button size="lg" className="text-lg px-8">Sign In</Button>
          </Link>
          <Link href="/sign-up">
            <Button size="lg" variant="outline" className="text-lg px-8">Sign Up</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}