import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import AuthScreen from "@/components/AuthScreen";
import NotFound from "@/pages/NotFound";
import FocusHistory from "@/pages/FocusHistory";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import Home from "./pages/Home";
import ResetPasswordScreen from "./components/ResetPasswordScreen";

function Router() {
  return <Switch>
    <Route path="/" component={Home} />
    <Route path="/this-week" component={Home} />
    <Route path="/loose-notes" component={Home} />
    <Route path="/focus-history" component={FocusHistory} />
    <Route path="/404" component={NotFound} />
    <Route component={NotFound} />
  </Switch>;
}

function AuthGate() {
  const { configured, loading, user, recoveryMode } = useAuth();
  if (!configured) return <Router />;
  if (loading) return <main className="auth-loading" aria-live="polite"><div className="auth-brand"><div className="auth-brand-mark"><img src="/images/dayweave-mark.webp" alt="" /></div><strong>dayweave</strong></div><p>Finding your way back...</p></main>;
  if (window.location.pathname === "/reset-password") return <ResetPasswordScreen />;
  if (recoveryMode) return <ResetPasswordScreen />;
  if (!user) return <AuthScreen />;
  return <Router />;
}

function App() {
  return <ErrorBoundary>
    <ThemeProvider defaultTheme="light">
      <TooltipProvider>
        <Toaster />
        <AuthProvider><AuthGate /></AuthProvider>
      </TooltipProvider>
    </ThemeProvider>
  </ErrorBoundary>;
}

export default App;
