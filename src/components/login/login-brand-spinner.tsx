"use client";

type LoginBrandSpinnerProps = {
  /**
   * - `default`: wordmark completo PROEXPRESS / TALLER AUTOMOTRIZ
   * - `hero`: escala mayor para pantallas completas
   * - `compact`: versión mini en línea (solo letras PROEXPRESS) para botones o campos de búsqueda
   */
  variant?: "default" | "hero" | "compact";
  /** Texto opcional sutil debajo del spinner tipográfico. */
  label?: string;
};

const PRO_CHARS = ["P", "R", "O"];
const EXPRESS_CHARS = ["E", "X", "P", "R", "E", "S", "S"];

export function LoginBrandSpinner({
  variant = "default",
  label,
}: LoginBrandSpinnerProps) {
  const hero = variant === "hero";
  const compact = variant === "compact";
  const totalChars = PRO_CHARS.length + EXPRESS_CHARS.length;
  const sweepDurationSec = compact ? 1.35 : 1.75;
  const staggerSec = sweepDurationSec / (totalChars + 4);

  const rootClass = hero
    ? "login-taller-spinner login-taller-spinner--hero"
    : compact
      ? "login-taller-spinner login-taller-spinner--compact"
      : "login-taller-spinner";

  return (
    <div
      className={rootClass}
      style={
        {
          "--sweep-dur": `${sweepDurationSec.toFixed(2)}s`,
          "--sweep-stagger": `${staggerSec.toFixed(4)}s`,
        } as React.CSSProperties
      }
      role="status"
      aria-live="polite"
      aria-label="Cargando Pro Express Taller Automotriz"
    >
      <div className="login-taller-spinner__lockup" aria-hidden>
        {/* Fila 1: PROEXPRESS (las letras son el spinner) */}
        <p className="login-taller-spinner__word">
          <span className="login-taller-spinner__group-pro">
            {PRO_CHARS.map((ch, i) => (
              <span
                key={`pro-${ch}-${i}`}
                className="login-taller-spinner__char login-taller-spinner__char--pro"
                style={{ "--i": i } as React.CSSProperties}
              >
                {ch}
              </span>
            ))}
          </span>
          <span className="login-taller-spinner__group-express">
            {EXPRESS_CHARS.map((ch, i) => (
              <span
                key={`exp-${ch}-${i}`}
                className="login-taller-spinner__char login-taller-spinner__char--express"
                style={{ "--i": PRO_CHARS.length + i } as React.CSSProperties}
              >
                {ch}
              </span>
            ))}
          </span>
        </p>

        {/* Fila 2: ——— TALLER AUTOMOTRIZ ——— con reglas rojas simétricas */}
        {!compact ? (
          <div className="login-taller-spinner__tagline-row">
            <span className="login-taller-spinner__rule login-taller-spinner__rule--left">
              <span className="login-taller-spinner__rule-beam" />
            </span>
            <span className="login-taller-spinner__tagline">
              TALLER AUTOMOTRIZ
            </span>
            <span className="login-taller-spinner__rule login-taller-spinner__rule--right">
              <span className="login-taller-spinner__rule-beam" />
            </span>
          </div>
        ) : null}
      </div>

      {label && !compact ? (
        <p className="login-taller-spinner__label" aria-hidden>
          {label}
        </p>
      ) : null}

      <span className="sr-only">Cargando Pro Express Taller Automotriz…</span>
    </div>
  );
}

export function BrandLoadingOverlay({
  show,
  label,
}: {
  show: boolean;
  label?: string;
}) {
  if (!show) return null;

  return (
    <div
      className="dte-brand-overlay fixed inset-0 z-[110] flex items-center justify-center px-6 print:hidden"
      role="dialog"
      aria-modal="true"
      aria-label={label || "Cargando Pro Express Taller Automotriz"}
    >
      <div className="dte-brand-overlay__stage">
        <LoginBrandSpinner variant="default" label={label} />
      </div>
    </div>
  );
}
