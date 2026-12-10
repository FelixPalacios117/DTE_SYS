import { Navigate, Outlet, useLocation } from "react-router-dom";
import { AppShell } from "@/components/layout/app-shell";
import { NavigationProgress } from "@/components/layout/navigation-progress";
import { LoginBrandSpinner } from "@/components/login/login-brand-spinner";
import { useAuth } from "@/lib/auth/auth-context";

export function AuthenticatedLayout() {
  const auth = useAuth();
  const location = useLocation();

  if (auth.status === "loading") {
    return (
      <div className="app-ambient flex min-h-dvh flex-col items-center justify-center px-6">
        <LoginBrandSpinner variant="hero" />
      </div>
    );
  }

  if (auth.status === "unauthenticated") {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname + location.search }}
      />
    );
  }

  return (
    <NavigationProgress>
      <AppShell>
        <Outlet />
      </AppShell>
    </NavigationProgress>
  );
}
