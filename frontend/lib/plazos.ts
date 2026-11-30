// Plazos del laboratorio:
//   * 48 h desde la extracción para correr la muestra (obtener la tira).
//   * 15 días desde la corrida para hacer la densitometría. Pasado ese plazo
//     todavía se puede analizar, pero se recomienda hacerlo antes para lograr
//     una mejor lectura de la tira.

import type { Muestra } from "./tipos-muestras";

export const LIMITE_CORRIDA_HORAS = 48;
export const DIAS_RECOMENDADOS_ANALISIS = 15;

/** La muestra ya se corrió, pero la corrida fue después de las 48 h. */
export function corridaFueraDePlazo(muestra: Muestra): boolean {
  return (
    muestra.estado_48h === "procesada" &&
    muestra.horas_transcurridas > LIMITE_CORRIDA_HORAS
  );
}

/** Hay tira obtenida pero todavía no se guardó ninguna densitometría. */
export function tiraPendienteDeAnalisis(muestra: Muestra): boolean {
  return muestra.estado_48h === "procesada" && !muestra.analizada;
}

/**
 * Días desde la corrida hasta el primer análisis o hasta ahora si sigue
 * pendiente. La vista ya los calcula; el respaldo sirve para datos viejos.
 */
export function diasDesdeCorrida(muestra: Muestra): number | null {
  if (
    muestra.dias_desde_corrida != null &&
    Number.isFinite(muestra.dias_desde_corrida)
  ) {
    return muestra.dias_desde_corrida;
  }
  if (!muestra.fecha_corrida) return null;
  const corrida = new Date(muestra.fecha_corrida).getTime();
  if (Number.isNaN(corrida)) return null;
  return (Date.now() - corrida) / 86_400_000;
}

/** Días que quedan antes de los 15 recomendados (negativo si ya pasaron). */
export function diasRestantesAnalisis(muestra: Muestra): number | null {
  const dias = diasDesdeCorrida(muestra);
  if (dias == null) return null;
  return DIAS_RECOMENDADOS_ANALISIS - dias;
}
