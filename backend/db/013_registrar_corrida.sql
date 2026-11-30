-- 013: registrar la corrida de la muestra (obtención de la tira).
--
-- Regla del laboratorio:
--   * La muestra tiene 48 h desde la extracción para ser corrida.
--   * Una vez obtenida la tira, la densitometría puede hacerse hasta 15 días
--     después de la corrida. Se recomienda analizarla antes para una mejor
--     lectura.
--
-- La fecha de corrida se registra en la muestra (no en el ensayo), porque el
-- ensayo se guarda recién cuando se hace la densitometría. El ensayo conserva
-- `fecha_corrida` con la fecha real de la corrida y `creado_en` con la fecha
-- en que se guardó el análisis.

begin;

alter table public.muestra_animal
  add column if not exists fecha_corrida timestamptz;

alter table public.muestra_animal
  add column if not exists corrida_registrada_por uuid
    references public.investigador(id_investigador);

alter table public.muestra_animal
  add column if not exists corrida_registrada_en timestamptz;

create index if not exists muestra_animal_fecha_corrida_idx
  on public.muestra_animal (fecha_corrida);

-- La corrida no puede ser anterior a la extracción ni futura.
create or replace function public.validar_fecha_corrida_muestra()
returns trigger
language plpgsql
as $$
begin
  if new.fecha_corrida is not null then
    if new.fecha_corrida < new.fecha_hora_extraccion then
      raise exception 'La fecha de corrida (%) no puede ser anterior a la extracción (%)',
        new.fecha_corrida, new.fecha_hora_extraccion
        using errcode = 'P0001';
    end if;

    if new.fecha_corrida > now() + interval '10 minutes' then
      raise exception 'La fecha de corrida no puede ser futura'
        using errcode = 'P0001';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_validar_fecha_corrida_muestra on public.muestra_animal;

create trigger trg_validar_fecha_corrida_muestra
  before insert or update of fecha_corrida, fecha_hora_extraccion
  on public.muestra_animal
  for each row
  execute function public.validar_fecha_corrida_muestra();

-- La vista conserva las columnas anteriores y agrega:
--   fecha_corrida        fecha efectiva de la corrida (muestra o ensayo viejo)
--   primera_analisis     fecha en que se guardó el primer ensayo
--   analizada            true si ya tiene al menos un ensayo guardado
--   dias_desde_corrida   días desde la corrida hasta el análisis o hasta ahora
drop view if exists public.muestra_con_estado;

create view public.muestra_con_estado
with (security_invoker = true) as
select
  m.id_muestra,
  m.id_campana,
  m.codigo_animal,
  m.especie,
  m.fecha_hora_extraccion,
  coalesce(m.fecha_corrida, e.primera_corrida) as fecha_corrida,
  e.primera_corrida,
  e.primera_analisis,
  round(
    (extract(epoch from (
      coalesce(m.fecha_corrida, e.primera_corrida, now()) - m.fecha_hora_extraccion
    )) / 3600)::numeric,
    1
  ) as horas_transcurridas,
  case
    when m.fecha_corrida is not null or e.primera_corrida is not null then 'procesada'
    when now() - m.fecha_hora_extraccion < interval '24 hours' then 'verde'
    when now() - m.fecha_hora_extraccion > interval '40 hours' then 'rojo'
    else 'amarillo'
  end as estado_48h,
  (e.total_ensayos > 0) as analizada,
  case
    when coalesce(m.fecha_corrida, e.primera_corrida) is null then null
    when e.primera_analisis is not null then
      round(
        (extract(epoch from (
          e.primera_analisis - coalesce(m.fecha_corrida, e.primera_corrida)
        )) / 86400)::numeric,
        1
      )
    else
      round(
        (extract(epoch from (
          now() - coalesce(m.fecha_corrida, e.primera_corrida)
        )) / 86400)::numeric,
        1
      )
  end as dias_desde_corrida,
  m.creado_por,
  m.creado_en
from public.muestra_animal m
left join (
  select
    id_muestra,
    min(fecha_corrida) as primera_corrida,
    min(creado_en) as primera_analisis,
    count(*) as total_ensayos
  from public.ensayo_electroforetico
  group by id_muestra
) e on e.id_muestra = m.id_muestra;

commit;
