/**
 * Conversión de importes numéricos a texto en español
 * Formato requerido por el Ministerio de Hacienda (El Salvador)
 * Ejemplo: 125.50 -> "CIENTO VEINTICINCO DÓLARES CON 50/100 USD"
 */

const UNIDADES = [
  "",
  "UN",
  "DOS",
  "TRES",
  "CUATRO",
  "CINCO",
  "SEIS",
  "SIETE",
  "OCHO",
  "NUEVE",
  "DIEZ",
  "ONCE",
  "DOCE",
  "TRECE",
  "CATORCE",
  "QUINCE",
  "DIECISÉIS",
  "DIECISIETE",
  "DIECIOCHO",
  "DIECINUEVE",
  "VEINTE",
  "VEINTIÚN",
  "VEINTIDÓS",
  "VEINTITRÉS",
  "VEINTICUATRO",
  "VEINTICINCO",
  "VEINTISÉIS",
  "VEINTISIETE",
  "VEINTIOCHO",
  "VEINTINUEVE",
];

const DECENAS = [
  "",
  "DIEZ",
  "VEINTE",
  "TREINTA",
  "CUARENTA",
  "CINCUENTA",
  "SESENTA",
  "SETENTA",
  "OCHENTA",
  "NOVENTA",
];

const CENTENAS = [
  "",
  "CIENTO",
  "DOSCIENTOS",
  "TRESCIENTOS",
  "CUATROCIENTOS",
  "QUINIENTOS",
  "SEISCIENTOS",
  "SETECIENTOS",
  "OCHOCIENTOS",
  "NOVECIENTOS",
];

function leerGrupoDeTres(n: number): string {
  if (n === 0) return "";
  if (n === 100) return "CIEN";

  const c = Math.floor(n / 100);
  const resto = n % 100;
  let str = "";

  if (c > 0) {
    str += CENTENAS[c] + " ";
  }

  if (resto < 30) {
    str += UNIDADES[resto];
  } else {
    const d = Math.floor(resto / 10);
    const u = resto % 10;
    str += DECENAS[d];
    if (u > 0) {
      str += " Y " + UNIDADES[u];
    }
  }

  return str.trim();
}

export function numeroALetras(monto: number): string {
  if (isNaN(monto) || monto < 0) return "CERO DÓLARES CON 00/100 USD";

  // Usar centavos enteros para evitar imprecisiones de punto flotante
  const totalCentavos = Math.round(monto * 100);
  const entero = Math.floor(totalCentavos / 100);
  const centavos = totalCentavos % 100;
  const centavosStr = centavos.toString().padStart(2, "0");

  if (entero === 0) {
    return `CERO DÓLARES CON ${centavosStr}/100 USD`;
  }

  // Grupos de tres dígitos (hasta millones)
  const millones = Math.floor(entero / 1_000_000);
  const miles = Math.floor((entero % 1_000_000) / 1_000);
  const unidades = entero % 1_000;

  const partes: string[] = [];

  if (millones > 0) {
    if (millones === 1) {
      partes.push("UN MILLÓN");
    } else {
      partes.push(`${leerGrupoDeTres(millones)} MILLONES`);
    }
  }

  if (miles > 0) {
    if (miles === 1) {
      partes.push("MIL");
    } else {
      partes.push(`${leerGrupoDeTres(miles)} MIL`);
    }
  }

  if (unidades > 0) {
    partes.push(leerGrupoDeTres(unidades));
  }

  const textoEntero = partes.join(" ").trim();
  const moneda = entero === 1 ? "DÓLAR" : "DÓLARES";

  return `${textoEntero} ${moneda} CON ${centavosStr}/100 USD`.toUpperCase();
}

