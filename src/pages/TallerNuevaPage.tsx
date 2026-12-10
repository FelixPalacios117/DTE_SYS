import { Suspense } from "react";
import { useSearchParams } from "react-router-dom";
import { FichaIngresoForm } from "@/components/taller/ficha-ingreso-form";
import { LoginBrandSpinner } from "@/components/login/login-brand-spinner";

function NuevaFichaContent() {
  const [searchParams] = useSearchParams();
  const placa = searchParams.get("placa") ?? undefined;
  return <FichaIngresoForm initialPlaca={placa} />;
}

export default function NuevaFichaTallerPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[55dvh] items-center justify-center">
          <LoginBrandSpinner />
        </div>
      }
    >
      <NuevaFichaContent />
    </Suspense>
  );
}
