"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Eye, MapPin } from "lucide-react";

import Cargando from "@/components/Cargando";
import MarcoDashboard from "@/components/MarcoDashboard";
import FormularioMuestra from "@/components/FormularioMuestra";
import Semaforo from "@/components/Semaforo";
import { Button } from "@/components/ui/button";
import { useMuestras } from "@/hooks/useMuestras";
import { listarEnsayos } from "@/lib/api-ensayos";
import type { EnsayoGuardado } from "@/lib/tipos-ensayos";
import type { Especie, Muestra } from "@/lib/tipos-muestras";

const PLURALES: Record<Especie, string> = {
  Llama: "llamas",
  Vicuña: "vicuñas",
  Oveja: "ovejas",
  Caballo: "caballos",
};

type FilaMuestra = Muestra & {
  ensayos: EnsayoGuardado[];
  investigadores: string[];
  ultimaCorrida: string | null;
};

function investigadorEnsayo(e: EnsayoGuardado): string {
  return e.investigador_nombre || e.id_investigador;
}

function num(n: number | undefined, dec = 2): string {
  if (n == null || Number.isNaN(n)) return "—";
  return n.toLocaleString("es-AR", {
    minimumFractionDigits: dec,
    maximumFractionDigits: dec,
  });
}

function formatearFecha(iso: string): string {
  const [anio, mes, dia] = iso.slice(0, 10).split("-");
  return `${dia}/${mes}/${anio}`;
}

function formatearFechaHora(iso: string): string {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return "";
  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(fecha);
}

function resumenEspecies(muestras: Muestra[]): string {
  const conteo = new Map<Especie, number>();
  for (const m of muestras) {
    conteo.set(m.especie, (conteo.get(m.especie) ?? 0) + 1);
  }
  return [...conteo.entries()]
    .map(([especie, n]) =>
      n === 1 ? `1 ${especie.toLowerCase()}` : `${n} ${PLURALES[especie]}`,
    )
    .join(" · ");
}

export default function DetalleCampanaCliente({
  idCampana,
}: {
  idCampana: number;
}) {
  const { campanas, muestras, cargando, error, recargar } = useMuestras();
  const [ensayos, setEnsayos] = useState<EnsayoGuardado[]>([]);

  useEffect(() => {
    let vivo = true;
    listarEnsayos()
      .then((lista) => {
        if (vivo) setEnsayos(lista);
      })
      .catch(() => {
        // Sin ensayos la tabla igual funciona: muestra 0 y "—".
      });
    return () => {
      vivo = false;
    };
  }, []);

  const campana = useMemo(
    () => campanas.find((c) => c.id_campana === idCampana),
    [campanas, idCampana],
  );

  const susMuestras = useMemo(() => {
    const lista = muestras.filter((m) => m.id_campana === idCampana);
    // Orden natural por código: O-1, O-2, O-10.
    lista.sort((a, b) =>
      a.codigo_animal.localeCompare(b.codigo_animal, "es", { numeric: true }),
    );
    return lista;
  }, [muestras, idCampana]);

  const filasMuestra = useMemo<FilaMuestra[]>(() => {
    const ensayosPorMuestra = new Map<number, EnsayoGuardado[]>();
    for (const e of ensayos) {
      const lista = ensayosPorMuestra.get(e.id_muestra) ?? [];
      lista.push(e);
      ensayosPorMuestra.set(e.id_muestra, lista);
    }
    return susMuestras.map((m) => {
      const es = ensayosPorMuestra.get(m.id_muestra) ?? [];
      const investigadores = Array.from(
        new Set(es.map(investigadorEnsayo)),
      ).sort((a, b) => a.localeCompare(b, "es"));
      const ultimaCorrida =
        es.length > 0
          ? es
              .map((e) => e.fecha_corrida)
              .sort()
              .at(-1) ?? null
          : null;
      return { ...m, ensayos: es, investigadores, ultimaCorrida };
    });
  }, [susMuestras, ensayos]);

  return (
    <MarcoDashboard
      activa="muestras"
      titulo={campana ? campana.localidad_puna : `Campaña #${idCampana}`}
      subtitulo="Muestras de la salida y carga de nuevos animales."
    >
      <div className="space-y-6">
        <Link
          href="/muestras"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver a campañas
        </Link>

        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-800 shadow-xs">
            {error}
          </div>
        )}

        {cargando ? (
          <Cargando texto="Cargando campaña..." />
        ) : !campana ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-xs">
            <p className="text-base font-semibold text-slate-800">
              La campaña #{idCampana} no existe
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Puede haberse eliminado o el enlace está mal escrito.
            </p>
          </div>
        ) : (
          <>
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-7">
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <MapPin className="h-5.5 w-5.5" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-lg font-bold tracking-tight text-slate-900">
                    {campana.localidad_puna}
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Salida {formatearFecha(campana.fecha_salida)}
                    {campana.convenio_inta && " · Convenio INTA"}
                    {" · "}
                    {susMuestras.length}{" "}
                    {susMuestras.length === 1 ? "muestra" : "muestras"}
                    {susMuestras.length > 0 &&
                      ` (${resumenEspecies(susMuestras)})`}
                  </p>
                  {campana.observaciones && (
                    <p className="mt-2 text-sm text-slate-500">
                      {campana.observaciones}
                    </p>
                  )}
                </div>
              </div>
            </section>

            <FormularioMuestra
              campanas={campanas}
              muestras={muestras}
              idCampanaFija={campana.id_campana}
              onCreada={recargar}
            />

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-7">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-lg font-bold tracking-tight text-slate-900">
                  Animales de la campaña
                </h2>
                {susMuestras.length > 0 && (
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                    {susMuestras.length} cargadas
                  </span>
                )}
              </div>

              {filasMuestra.length === 0 ? (
                <p className="mt-4 rounded-xl border border-dashed border-slate-300 p-5 text-center text-sm text-slate-500">
                  Todavía no hay animales. Usá el formulario de arriba para
                  cargar el primero.
                </p>
              ) : (
                <div className="mt-4 max-h-[21rem] w-full overflow-auto rounded-lg border border-gray-200 bg-white">
                  <table className="w-full min-w-max text-sm">
                    <thead className="sticky top-0 z-10 border-b border-slate-300 bg-slate-100 text-left text-xs font-semibold uppercase tracking-wide text-slate-700 shadow-2xs">
                      <tr>
                        <th className="whitespace-nowrap px-3 py-2">
                          Código/animal
                        </th>
                        <th className="whitespace-nowrap px-3 py-2">Especie</th>
                        <th className="whitespace-nowrap px-3 py-2">
                          Extracción
                        </th>
                        <th className="whitespace-nowrap px-3 py-2">Horas</th>
                        <th className="whitespace-nowrap px-3 py-2">Estado</th>
                        <th className="whitespace-nowrap px-3 py-2">Ensayos</th>
                        <th className="whitespace-nowrap px-3 py-2">
                          Investigador(es)
                        </th>
                        <th className="whitespace-nowrap px-3 py-2">
                          Última corrida
                        </th>
                        <th className="whitespace-nowrap px-3 py-2">Detalle</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filasMuestra.map((m) => (
                        <tr
                          key={m.id_muestra}
                          className="border-t border-gray-100 align-top"
                        >
                          <td className="whitespace-nowrap px-3 py-2 font-medium">
                            {m.codigo_animal}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2">
                            {m.especie}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2">
                            {formatearFechaHora(m.fecha_hora_extraccion)}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2">
                            {num(m.horas_transcurridas, 1)}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2">
                            <Semaforo
                              estado={m.estado_48h}
                              horas={m.horas_transcurridas}
                              analizada={m.analizada}
                            />
                          </td>
                          <td className="whitespace-nowrap px-3 py-2">
                            {m.ensayos.length}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2 text-xs">
                            {m.investigadores.length
                              ? m.investigadores.join(", ")
                              : "—"}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2 text-xs">
                            {m.fecha_corrida
                              ? formatearFechaHora(m.fecha_corrida)
                              : m.ultimaCorrida
                                ? formatearFechaHora(m.ultimaCorrida)
                                : "—"}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2">
                            <Button
                              asChild
                              variant="outline"
                              size="xs"
                              className="border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 hover:text-emerald-800"
                            >
                              <Link href={`/muestras/${m.id_muestra}`}>
                                <Eye aria-hidden="true" />
                                Ver
                              </Link>
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </MarcoDashboard>
  );
}
