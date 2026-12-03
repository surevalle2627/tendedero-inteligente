import { useState } from 'react';
import { formatBoliviaTime } from '../lib/supabase';

function getSeverityMeta(rawSeverity) {
  const s = String(rawSeverity ?? 'info')
    .trim()
    .toLowerCase();

  if (s === 'critica' || s === 'crítica' || s === 'error' || s === 'alta') {
    return {
      key: 'critica',
      label: 'Crítica',
      card: 'border-rose-200 bg-rose-50/50',
      badge: 'bg-rose-100 text-rose-800 ring-rose-200',
      iconWrap: 'bg-rose-100 text-rose-700',
    };
  }
  if (s === 'advertencia' || s === 'warning' || s === 'media') {
    return {
      key: 'advertencia',
      label: 'Advertencia',
      card: 'border-amber-200 bg-amber-50/45',
      badge: 'bg-amber-100 text-amber-900 ring-amber-200',
      iconWrap: 'bg-amber-100 text-amber-700',
    };
  }
  return {
    key: 'info',
    label: 'Info',
    card: 'border-emerald-200/80 bg-emerald-50/30',
    badge: 'bg-emerald-100 text-emerald-800 ring-emerald-200',
    iconWrap: 'bg-emerald-100 text-emerald-700',
  };
}

export default function AlertasView({
  alertas,
  unreadCount,
  onMarkRead,
  onMarkAllRead,
  busyAlertId,
  busyMarkAll,
}) {
  const [filter, setFilter] = useState('todas');

  const visibleAlerts =
    filter === 'no_leidas'
      ? (alertas || []).filter((a) => !a.leida)
      : alertas || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Centro de alertas
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {unreadCount > 0
              ? `Tienes ${unreadCount} ${unreadCount === 1 ? 'alerta sin leer' : 'alertas sin leer'}.`
              : 'Todas las notificaciones están al día.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setFilter('todas')}
              className={`rounded-lg px-3 py-1.5 transition-colors ${
                filter === 'todas'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Todas ({alertas.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('no_leidas')}
              className={`rounded-lg px-3 py-1.5 transition-colors ${
                filter === 'no_leidas'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sin leer ({unreadCount})
            </button>
          </div>

          <button
            type="button"
            disabled={unreadCount === 0 || busyMarkAll}
            onClick={onMarkAllRead}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm shadow-emerald-600/20 transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 disabled:shadow-none"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            <span>{busyMarkAll ? 'Actualizando...' : 'Marcar todas leídas'}</span>
          </button>
        </div>
      </div>

      {visibleAlerts.length === 0 ? (
        <div className="rounded-3xl border border-slate-200/80 bg-white p-10 text-center shadow-sm">
          <p className="text-sm font-semibold text-slate-700">
            {filter === 'no_leidas'
              ? 'No tienes alertas pendientes sin leer'
              : 'No hay alertas registradas'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Las notificaciones críticas, advertencias e informativas del ESP32 aparecerán aquí al instante.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {visibleAlerts.map((alerta, idx) => {
            const sev = getSeverityMeta(alerta.severidad);
            const isRead = Boolean(alerta.leida);
            const ts = alerta.creada_en;
            const tipo = alerta.tipo ? String(alerta.tipo).replaceAll('_', ' ') : null;
            const message = alerta.mensaje ?? 'Notificación del dispositivo';

            return (
              <li
                key={alerta.id ?? `${ts}-${idx}`}
                className={`rounded-2xl border p-4 transition-all sm:p-5 ${
                  isRead
                    ? 'border-slate-200/80 bg-white/80 opacity-80'
                    : `${sev.card} shadow-sm`
                }`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-3">
                    <span
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${sev.iconWrap}`}
                    >
                      {sev.key === 'critica' ? (
                        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <circle cx="12" cy="12" r="10" />
                          <line x1="12" y1="8" x2="12" y2="12" />
                          <line x1="12" y1="16" x2="12.01" y2="16" />
                        </svg>
                      ) : sev.key === 'advertencia' ? (
                        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                          <line x1="12" y1="9" x2="12" y2="13" />
                          <line x1="12" y1="17" x2="12.01" y2="17" />
                        </svg>
                      ) : (
                        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <circle cx="12" cy="12" r="10" />
                          <line x1="12" y1="16" x2="12" y2="12" />
                          <line x1="12" y1="8" x2="12.01" y2="8" />
                        </svg>
                      )}
                    </span>

                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ring-inset ${sev.badge}`}
                        >
                          {sev.label}
                        </span>
                        {tipo && (
                          <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold capitalize text-slate-600">
                            {tipo}
                          </span>
                        )}
                        {!isRead ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                            Nueva
                          </span>
                        ) : (
                          <span className="text-[11px] font-semibold text-slate-400">
                            Leída
                          </span>
                        )}
                        <time
                          dateTime={ts || undefined}
                          className="text-xs font-semibold tabular-nums text-slate-500"
                        >
                          {formatBoliviaTime(ts)}
                        </time>
                      </div>

                      <p className="text-sm leading-relaxed text-slate-700">{message}</p>
                    </div>
                  </div>

                  {!isRead ? (
                    <button
                      type="button"
                      disabled={busyAlertId === alerta.id}
                      onClick={() => onMarkRead(alerta.id)}
                      className="shrink-0 self-start rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-xs transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 disabled:opacity-60"
                    >
                      {busyAlertId === alerta.id ? 'Guardando...' : 'Marcar leída'}
                    </button>
                  ) : (
                    <span className="shrink-0 self-start rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-500">
                      Leída
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
