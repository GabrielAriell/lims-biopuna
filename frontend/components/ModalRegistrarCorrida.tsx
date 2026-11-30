"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Clock, X } from "lucide-react";

import SelectorFecha from "@/components/SelectorFecha";
import { registrarCorrida } from "@/lib/api-muestras";
import { LIMITE_CORRIDA_HORAS } from "@/lib/plazos";
import type { Muestra } from "@/lib/tipos-muestras";

type Props = {
  muestra: Muestra;
  onCerrar: () => void;
  onRegistrada: (muestra: Muestra) => void;
};

const BOTON_PRIMARIO =
  "inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-2xs transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto";
const BOTON_LINEA =
  "inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 sm:w-auto";

const formato = new Intl.DateTimeFormat("es-AR", {
  dateStyle: "short",
  timeStyle: "short",
});

function aInputLocal(fecha: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${fecha.getFullYear()}-${pad(fecha.getMonth() + 1)}-${pad(fecha.getDate())}T${pad(fecha.getHours())}:${pad(fecha.getMinutes())}`;
}

function formatear(iso: string): string {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return iso;
  return formato.format(fecha);
}

export default function ModalRegistrarCorrida({
  muestra,
  onCerrar,
  onRegistrada,
}: Props) {
  const extraccion = new Date(muestra.fecha_hora_extraccion);
  const extraccionValida = !Number.isNaN(extraccion.getTime());
  const extraccionFutura =
    extraccionValida && extraccion.getTime() > Date.now() + 10 * 60_000;

  const [fechaLocal, setFechaLocal] = useState(() =>
    aInputLocal(
      muestra.fecha_corrida ? new Date(muestra.fecha_corrida) : new Date(),
    ),
  );
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const anterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function alPresionar(evento: KeyboardEvent) {
      if (evento.key === "Escape") onCerrar();
    }
    window.addEventListener("keydown", alPresionar);
    return () => {
      document.body.style.overflow = anterior;
      window.removeEventListener("keydown", alPresionar);
    };
  }, [onCerrar]);

  const fecha = fechaLocal ? new Date(fechaLocal) : null;
  const horas =
    fecha && !Number.isNaN(fecha.getTime()) && extraccionValida
      ? (fecha.getTime() - extraccion.getTime()) / 3_600_000
      : null;
  const corridaTarde = horas != null && horas > LIMITE_CORRIDA_HORAS;

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    if (extraccionFutura) {
      setError(
        "La extracción figura en el futuro: corregí la fecha de extracción antes de registrar la corrida.",
      );
      return;
    }
    if (!fecha || Number.isNaN(fecha.getTime())) {
      setError("Elegí la fecha y hora en que se corrió la muestra");
      return;
    }
    if (extraccionValida && fecha.getTime() < extraccion.getTime()) {
      setError("La corrida no puede ser anterior a la extracción");
      return;
    }
    if (fecha.getTime() > Date.now() + 10 * 60_000) {
      setError("La fecha de corrida no puede ser futura");
      return;
    }

    setEnviando(true);
    setError(null);
    try {
      const actualizada = await registrarCorrida(
        muestra.id_muestra,
        fecha.toISOString(),
      );
      onRegistrada(actualizada);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "No se pudo registrar la corrida",
      );
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onCerrar}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-corrida"
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-slate-200 bg-white p-5 shadow-xl sm:rounded-2xl sm:p-6"
        onClick={(evento) => evento.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="titulo-corrida"
              className="text-lg font-bold tracking-tight text-slate-900"
            >
              {muestra.fecha_corrida ? "Corregir corrida" : "Registrar corrida"}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {muestra.codigo_animal} · {muestra.especie} · {muestra.localidad_puna}
            </p>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar"
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
          <p className="flex items-center gap-1.5 font-medium">
            <Clock className="h-4 w-4 text-slate-500" />
            Extracción: {formatear(muestra.fecha_hora_extraccion)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            La corrida marca el momento en que se obtuvo la tira. Ahí se detiene
            el plazo de 48 h y empieza el plazo recomendado de 15 días para la
            densitometría.
          </p>
        </div>

        <form onSubmit={enviar} className="mt-4 space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Fecha y hora de la corrida
            </label>
            <SelectorFecha
              conHora
              value={fechaLocal}
              onChange={setFechaLocal}
              placeholder="Elegí fecha y hora de la corrida"
              disabled={enviando}
            />
          </div>

          {horas != null && horas >= 0 && (
            <p
              className={`rounded-lg border px-3 py-2 text-sm font-medium ${
                corridaTarde
                  ? "border-amber-200 bg-amber-50 text-amber-900"
                  : "border-emerald-200 bg-emerald-50 text-emerald-900"
              }`}
            >
              {corridaTarde
                ? `La corrida quedó ${horas.toFixed(1)} h después de la extracción (supera las 48 h). Se puede registrar igual, pero queda marcada como corrida fuera de plazo.`
                : `Corrida dentro de plazo: ${horas.toFixed(1)} h desde la extracción.`}
            </p>
          )}

          {extraccionFutura && (
            <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              La extracción figura en el futuro (
              {formatear(muestra.fecha_hora_extraccion)}). Corregí la fecha de
              extracción antes de registrar la corrida.
            </p>
          )}

          {error && (
            <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              {error}
            </p>
          )}

          <div className="flex flex-col gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onCerrar}
              disabled={enviando}
              className={BOTON_LINEA}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={enviando || extraccionFutura}
              className={BOTON_PRIMARIO}
            >
              {enviando
                ? "Guardando..."
                : muestra.fecha_corrida
                  ? "Guardar corrección"
                  : "Registrar corrida"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
