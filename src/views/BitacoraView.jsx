import {
  formatBoliviaTime,
  formatRawStateLabel,
} from '../lib/supabase';

function statePillClasses(raw) {
  const s = String(raw ?? '').toLowerCase();
  if (s.includes('fallo') || s.includes('error')) {
    return 'bg-rose-50 text-rose-700 ring-rose-200';
  }
  if (s.includes('extend') || s.includes('abiert')) {
    return 'bg-emerald-50 text-emerald-800 ring-emerald-200';
  }
  if (s.includes('retra') || s.includes('cerrad') || s.includes('recog')) {
    return 'bg-sky-50 text-sky-800 ring-sky-200';
  }
  return 'bg-slate-100 text-slate-700 ring-slate-200';
}

export default function BitacoraView({ eventos }) {
  const items = (eventos || []).slice(0, 20);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Bitácora de eventos
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Últimos {items.length} cambios de estado registrados por el ESP32 (hora Bolivia · America/La_Paz).
          </p>
        </div>
      </div>

      <section className="rounded-3xl border border-slate-200/80 bg-white shadow-sm">
        {items.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-slate-700">
              No hay eventos registrados todavía
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Aquí aparecerá cada transición automática o manual del techo.
            </p>
          </div>
        ) : (
          <ol className="divide-y divide-slate-100">
            {items.map((evento, index) => {
              const prevState = evento.estado_anterior ?? '—';
              const nextState = evento.estado_nuevo ?? '—';
              const motivo = evento.motivo ?? 'Sin motivo registrado';
              const ts = evento.fecha_cambio;

              return (
                <li
                  key={evento.id ?? `${ts}-${index}`}
                  className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-emerald-50/25 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 font-semibold ring-1 ring-inset ${statePillClasses(
                          prevState
                        )}`}
                      >
                        {formatRawStateLabel(prevState)}
                      </span>
                      <span className="font-bold text-slate-400" aria-hidden="true">
                        →
                      </span>
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 font-semibold ring-1 ring-inset ${statePillClasses(
                          nextState
                        )}`}
                      >
                        {formatRawStateLabel(nextState)}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-slate-800">{motivo}</p>
                  </div>

                  <time
                    dateTime={ts || undefined}
                    className="shrink-0 text-xs font-semibold tabular-nums text-slate-500 sm:text-right"
                  >
                    {formatBoliviaTime(ts)}
                  </time>
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </div>
  );
}
