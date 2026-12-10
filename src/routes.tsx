import { Navigate, Route, Routes } from "react-router-dom";
import { AuthenticatedLayout } from "@/layouts/AuthenticatedLayout";
import { useAuth } from "@/lib/auth/auth-context";
import { LoginBrandSpinner } from "@/components/login/login-brand-spinner";
import LoginPage from "@/pages/LoginPage";
import DashboardPage from "@/pages/DashboardPage";
import FacturasPage from "@/pages/FacturasPage";
import NuevaFacturaPage from "@/pages/NuevaFacturaPage";
import FacturaDetallePage from "@/pages/FacturaDetallePage";
import TallerPage from "@/pages/TallerPage";
import TallerNuevaPage from "@/pages/TallerNuevaPage";
import TallerDetallePage from "@/pages/TallerDetallePage";
import TallerVehiculoPage from "@/pages/TallerVehiculoPage";
import ClientesPage from "@/pages/ClientesPage";
import ProductosPage from "@/pages/ProductosPage";
import CalculadoraPage from "@/pages/CalculadoraPage";
import ConfiguracionPage from "@/pages/ConfiguracionPage";
import NotFoundPage from "@/pages/NotFoundPage";

function PublicOnlyLogin() {
  const auth = useAuth();
  if (auth.status === "loading") {
    return (
      <div className="app-ambient flex min-h-dvh flex-col items-center justify-center px-6">
        <LoginBrandSpinner variant="hero" />
      </div>
    );
  }
  if (auth.status === "authenticated") {
    return <Navigate to="/" replace />;
  }
  return <LoginPage />;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<PublicOnlyLogin />} />

      <Route element={<AuthenticatedLayout />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/facturas" element={<FacturasPage />} />
        <Route path="/facturas/nueva" element={<NuevaFacturaPage />} />
        <Route path="/facturas/:id" element={<FacturaDetallePage />} />
        <Route path="/taller" element={<TallerPage />} />
        <Route path="/taller/nueva" element={<TallerNuevaPage />} />
        <Route path="/taller/vehiculo/:vehiculoId" element={<TallerVehiculoPage />} />
        <Route path="/taller/:id" element={<TallerDetallePage />} />
        <Route path="/clientes" element={<ClientesPage />} />
        <Route path="/productos" element={<ProductosPage />} />
        <Route path="/calculadora" element={<CalculadoraPage />} />
        <Route path="/configuracion" element={<ConfiguracionPage />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
