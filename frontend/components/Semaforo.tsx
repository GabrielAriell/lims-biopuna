import type { EstadoMuestra } from "@/lib/tipos-muestras";

type Estilo = { etiqueta: string; clase: string; punto: string };

const ESTILOS: Record<EstadoMuestra, Estilo> = {
  verde: {
    etiqueta: "En plazo",
    clase: "border-green-300 bg-green-50 text-green-800",
    punto: "bg-green-500",
  },
  amarillo: {
    etiqueta: "Atención",
    clase: "border-yellow-300 bg-yellow-50 text-yellow-800",
    punto: "bg-yellow-500",
  },
  rojo: {
    etiqueta: "Fuera de plazo",
    clase: "border-red-300 bg-red-50 text-red-800",
    punto: "bg-red-500",
  },
  procesada: {
    etiqueta: "Procesada",
    clase: "border-gray-300 bg-gray-100 text-gray-700",
    punto: "bg-gray-400",
  },
};

const TIRA_OBTENIDA: Estilo = {
  etiqueta: "Tira obtenida",
  clase: "border-sky-300 bg-sky-50 text-sky-800",
  punto: "bg-sky-500",
};

const ANALIZADA: Estilo = {
  etiqueta: "Analizada",
  clase: "border-gray-300 bg-gray-100 text-gray-700",
  punto: "bg-gray-400",
};

const PROCESADA_TARDE: Estilo = {
  etiqueta: "Corrida fuera de plazo",
  clase: "border-red-300 bg-red-50 text-red-800",
  punto: "bg-red-500",
};

type Props = {
  estado: EstadoMuestra;
  /** Horas desde la extracción hasta la corrida (solo si ya se procesó). */
  horas?: number | null;
  /** true si ya tiene al menos un ensayo guardado. */
  analizada?: boolean;
};

export default function Semaforo({ estado, horas, analizada }: Props) {
  let estilo = ESTILOS[estado] ?? ESTILOS.rojo;

  if (estado === "procesada") {
    if (horas != null && horas > 48) {
      // La muestra se corrió después del plazo de 48 h.
      estilo = PROCESADA_TARDE;
    } else if (analizada === false) {
      // La tira ya está obtenida pero todavía no se hizo la densitometría.
      estilo = TIRA_OBTENIDA;
    } else if (analizada === true) {
      estilo = ANALIZADA;
    }
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${estilo.clase}`}
    >
      <span className={`h-2 w-2 rounded-full ${estilo.punto}`} />
      {estilo.etiqueta}
    </span>
  );
}
