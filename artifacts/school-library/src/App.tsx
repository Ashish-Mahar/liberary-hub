import { useEffect, useRef } from "react";
import { ClerkProvider, SignIn, SignUp, Show, useClerk, useUser } from "@clerk/react";
import { publishableKeyFromHost } from "@clerk/react/internal";
import { shadcn } from "@clerk/themes";
import { Switch, Route, Redirect, useLocation, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useGetMyProfile, getGetMyProfileQueryKey } from "@workspace/api-client-react";
import { ThemeProvider } from "@/components/theme-provider";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import Onboarding from "@/pages/onboarding";
import SuperAdminDashboard from "@/pages/super-admin/dashboard";
import SchoolsPage from "@/pages/super-admin/schools";
import LibrariansPage from "@/pages/super-admin/librarians";
import SuperAdminReports from "@/pages/super-admin/reports";
import LibrarianDashboard from "@/pages/librarian/dashboard";
import BooksPage from "@/pages/librarian/books";
import IssuePage from "@/pages/librarian/issue";
import ReturnsPage from "@/pages/librarian/returns";
import StudentsPage from "@/pages/librarian/students";
import LibrarianReports from "@/pages/librarian/reports";

const queryClient = new QueryClient();

const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);

const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

if (!clerkPubKey) {
  throw new Error("Missing VITE_CLERK_PUBLISHABLE_KEY");
}

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: "clerk",
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: "hsl(230 45% 30%)",
    colorForeground: "hsl(240 10% 3.9%)",
    colorMutedForeground: "hsl(240 3.8% 46.1%)",
    colorDanger: "hsl(0 84.2% 60.2%)",
    colorBackground: "white",
    colorInput: "white",
    colorInputForeground: "hsl(240 10% 3.9%)",
    colorNeutral: "hsl(240 5.9% 90%)",
    fontFamily: "Inter, sans-serif",
    borderRadius: "0.5rem",
  },
  elements: {
    rootBox: "w-full flex justify-center",
    cardBox: "bg-white rounded-2xl w-[440px] max-w-full overflow-hidden shadow-lg border",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none",
    footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
    headerTitle: "text-foreground font-bold text-2xl",
    headerSubtitle: "text-muted-foreground",
    socialButtonsBlockButtonText: "text-foreground font-medium",
    formFieldLabel: "text-foreground font-medium",
    footerActionLink: "text-primary hover:text-primary/90 font-medium",
    footerActionText: "text-muted-foreground",
    dividerText: "text-muted-foreground",
    identityPreviewEditButton: "text-primary",
    formFieldSuccessText: "text-green-600",
    alertText: "text-destructive",
  },
};

function SignInPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-muted/30 px-4">
      <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} />
    </div>
  );
}

function SignUpPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-muted/30 px-4">
      <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} />
    </div>
  );
}

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const queryClient = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (
        prevUserIdRef.current !== undefined &&
        prevUserIdRef.current !== userId
      ) {
        queryClient.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, queryClient]);

  return null;
}

function RoleRouter() {
  const { data: profile, isLoading, error } = useGetMyProfile({
    query: { retry: false, queryKey: getGetMyProfileQueryKey() },
  });

  if (isLoading) {
    return <div className="flex items-center justify-center min-h-[100dvh] text-muted-foreground text-sm">Loading...</div>;
  }

  if (error && (error as any).status === 404) {
    return <Redirect to="/onboarding" />;
  }

  if (profile?.role === "super_admin") {
    return <Redirect to="/super-admin/dashboard" />;
  } else if (profile?.role === "librarian_head") {
    return <Redirect to="/librarian/dashboard" />;
  }

  return <Redirect to="/onboarding" />;
}

function HomeRedirect() {
  return (
    <>
      <Show when="signed-in">
        <RoleRouter />
      </Show>
      <Show when="signed-out">
        <Home />
      </Show>
    </>
  );
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <ClerkQueryClientCacheInvalidator />
        <ThemeProvider defaultTheme="light">
          <TooltipProvider>
            <Switch>
              <Route path="/" component={HomeRedirect} />
              <Route path="/sign-in/*?" component={SignInPage} />
              <Route path="/sign-up/*?" component={SignUpPage} />
              <Route path="/onboarding">
                <Show when="signed-in">
                  <Onboarding />
                </Show>
                <Show when="signed-out">
                  <Redirect to="/" />
                </Show>
              </Route>

              <Route path="/super-admin/dashboard">
                <Show when="signed-in"><SuperAdminDashboard /></Show>
                <Show when="signed-out"><Redirect to="/" /></Show>
              </Route>
              <Route path="/super-admin/schools">
                <Show when="signed-in"><SchoolsPage /></Show>
                <Show when="signed-out"><Redirect to="/" /></Show>
              </Route>
              <Route path="/super-admin/librarians">
                <Show when="signed-in"><LibrariansPage /></Show>
                <Show when="signed-out"><Redirect to="/" /></Show>
              </Route>
              <Route path="/super-admin/reports">
                <Show when="signed-in"><SuperAdminReports /></Show>
                <Show when="signed-out"><Redirect to="/" /></Show>
              </Route>

              <Route path="/librarian/dashboard">
                <Show when="signed-in"><LibrarianDashboard /></Show>
                <Show when="signed-out"><Redirect to="/" /></Show>
              </Route>
              <Route path="/librarian/books">
                <Show when="signed-in"><BooksPage /></Show>
                <Show when="signed-out"><Redirect to="/" /></Show>
              </Route>
              <Route path="/librarian/issue">
                <Show when="signed-in"><IssuePage /></Show>
                <Show when="signed-out"><Redirect to="/" /></Show>
              </Route>
              <Route path="/librarian/returns">
                <Show when="signed-in"><ReturnsPage /></Show>
                <Show when="signed-out"><Redirect to="/" /></Show>
              </Route>
              <Route path="/librarian/students">
                <Show when="signed-in"><StudentsPage /></Show>
                <Show when="signed-out"><Redirect to="/" /></Show>
              </Route>
              <Route path="/librarian/reports">
                <Show when="signed-in"><LibrarianReports /></Show>
                <Show when="signed-out"><Redirect to="/" /></Show>
              </Route>

              <Route component={NotFound} />
            </Switch>
            <Toaster richColors position="top-right" />
          </TooltipProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <ClerkProviderWithRoutes />
    </WouterRouter>
  );
}

export default App;
