import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { fetchOrdenTallerById } from "@/lib/api/taller";
import { FichaIngresoForm } from "@/components/taller/ficha-ingreso-form";
import { LoginBrandSpinner } from "@/components/login/login-brand-spinner";
import { Button } from "@/components/ui/button";
import { AlertCircle, ArrowLeft } from "lucide-react";

export default function DetalleFichaTallerPage() {
  const { id = "" } = useParams<{ id: string }>();

  const {
    data: orden,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["taller-orden", id],
    queryFn: () => fetchOrdenTallerById(id),
  });

  if (isLoading) {
    return (
      <div className="flex min-h-[55dvh] items-center justify-center">
        <LoginBrandSpinner />
      </div>
    );
  }

  if (isError || !orden) {
    return (
      <div className="max-w-lg mx-auto py-12 space-y-4">
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-xs text-destructive flex items-start gap-2.5">
          <AlertCircle className="size-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Ficha de ingreso no encontrada</p>
            <p>
              {error instanceof Error
                ? error.message
                : "No se pudo cargar la ficha solicitada."}
            </p>
          </div>
        </div>
        <Link to="/taller">
          <Button variant="outline" size="sm" className="gap-1.5 text-xs">
            <ArrowLeft className="size-3.5" />
            Volver a Taller
          </Button>
        </Link>
      </div>
    );
  }

  return <FichaIngresoForm initialData={orden} />;
}
