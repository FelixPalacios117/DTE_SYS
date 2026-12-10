import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="app-ambient flex min-h-dvh flex-col items-center justify-center p-4 text-center">
      <div className="dte-surface accent-top-line max-w-md p-8">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-primary font-mono">404</p>
        <h2 className="mt-2 text-2xl font-extrabold text-foreground">Página no encontrada</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          El recurso solicitado no existe o ha sido movido.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-md shadow-primary/25 hover:brightness-110 transition-all"
        >
          Volver al inicio
        </Link>
      </div>
    </div>
  );
}
