import { useState } from 'react';
import {
  formatBoliviaClock,
  formatBoliviaTime,
  formatRawStateLabel,
  getLightStatus,
  getRainStatus,
  getRoofDistance,
} from '../lib/supabase';

const MAX_CM = 15;
const CHART_W = 760;
const CHART_H = 260;
const PAD = { top: 20, right: 20, bottom: 34, left: 44 };
const PLOT_W = CHART_W - PAD.left - PAD.right;
const PLOT_H = CHART_H - PAD.top - PAD.bottom;

function yForCm(cm) {
  const clamped = Math.max(0, Math.min(MAX_CM, Number(cm) || 0));
  return PAD.top + PLOT_H - (clamped / MAX_CM) * PLOT_H;
}

export default function TelemetriaView({ lecturas, dispositivo }) {
  const [selectedIndex, setSelectedIndex] = useState(null);

  // Últimas 40 lecturas ordenadas cronológicamente (izquierda: más antigua, derecha: más reciente)
  const chronological = [...(lecturas || [])].slice(0, 40).reverse();

  const closedLimit = Number(dispositivo?.distancia_retraida_cm ?? 3);
  const openLimit = Number(dispositivo?.umbral_distancia_cm ?? 12);

  const points = chronological
    .map((row, idx) => {
      const dist = getRoofDistance(row);
      if (dist === null) return null;
      const x =
        chronological.length > 1
          ? PAD.left + (idx / (chronological.length - 1)) * PLOT_W
          : PAD.left + PLOT_W / 2;
      const y = yForCm(dist);
      return { idx, x, y, dist, row };
    })
    .filter(Boolean);

  const polylinePoints = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPath =
    points.length > 1
      ? `M ${points[0].x.toFixed(1)} ${(PAD.top + PLOT_H).toFixed(1)} ` +
        points.map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') +
        ` L ${points[points.length - 1].x.toFixed(1)} ${(PAD.top + PLOT_H).toFixed(1)} Z`
      : '';

  const activePoint =
    selectedIndex !== null
      ? points.find((p) => p.idx === selectedIndex) ?? points[points.length - 1]
      : points[points.length - 1] ?? null;

  const yTicks = [0, 3, 6, 9, 12, 15];
  const yClosed = yForCm(closedLimit);
  const yOpen = yForCm(openLimit);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Telemetría en tiempo real
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Histórico de las últimas {chronological.length} lecturas registradas (hora Bolivia · America/La_Paz).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-emerald-800">
            <span className="h-0.5 w-4 border-t-2 border-dashed border-emerald-600" />
            Abierto: {openLimit} cm
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-sky-800">
            <span className="h-0.5 w-4 border-t-2 border-dashed border-sky-600" />
            Cerrado: {closedLimit} cm
          </span>
        </div>
      </div>

      {/* GRÁFICA SVG RESPONSIVA (0 a 15 cm) */}
      <section
        aria-label="Gráfica de distancia del techo"
        className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-6"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Posición del techo (HC-SR04 · 0 a 15 cm)
            </h2>
            <p className="text-xs text-slate-500">
              Toca o pasa el cursor sobre un punto para ver su detalle exacto.
            </p>
          </div>
          {activePoint && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl bg-[#f6f8f7] px-3 py-1.5 text-xs">
              <span className="font-bold tabular-nums text-emerald-700">
                {activePoint.dist.toFixed(1)} cm
              </span>
              <span className="text-slate-300">·</span>
              <span className="font-medium tabular-nums text-slate-600">
                {formatBoliviaClock(activePoint.row?.fecha_registro)}
              </span>
              <span className="text-slate-300">·</span>
              <span className="font-semibold text-slate-800">
                {formatRawStateLabel(activePoint.row?.estado)}
              </span>
            </div>
          )}
        </div>

        {points.length === 0 ? (
          <div className="flex h-56 items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-[#f6f8f7] text-sm font-medium text-slate-500">
            Aún no hay lecturas de distancia para graficar.
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${CHART_W} ${CHART_H}`}
              className="h-auto w-full min-w-[300px]"
              role="img"
              aria-label="Gráfica de las últimas 40 lecturas de distancia entre 0 y 15 centímetros"
            >
              <defs>
                <linearGradient id="distanceArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {/* Cuadrícula horizontal 0..15 cm */}
              {yTicks.map((tick) => {
                const y = yForCm(tick);
                return (
                  <g key={tick}>
                    <line
                      x1={PAD.left}
                      y1={y}
                      x2={CHART_W - PAD.right}
                      y2={y}
                      stroke="#e2e8f0"
                      strokeWidth="1"
                    />
                    <text
                      x={PAD.left - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-slate-400 text-[11px] font-medium"
                    >
                      {tick} cm
                    </text>
                  </g>
                );
              })}

              {/* Límite calibrado: Abierto */}
              <g>
                <line
                  x1={PAD.left}
                  y1={yOpen}
                  x2={CHART_W - PAD.right}
                  y2={yOpen}
                  stroke="#059669"
                  strokeWidth="1.6"
                  strokeDasharray="6 5"
                />
                <rect
                  x={CHART_W - PAD.right - 92}
                  y={Math.max(PAD.top, yOpen - 18)}
                  width="90"
                  height="16"
                  rx="8"
                  fill="#ecfdf5"
                />
                <text
                  x={CHART_W - PAD.right - 47}
                  y={Math.max(PAD.top, yOpen - 18) + 11.5}
                  textAnchor="middle"
                  className="fill-emerald-800 text-[10px] font-bold"
                >
                  Abierto ({openLimit} cm)
                </text>
              </g>

              {/* Límite calibrado: Cerrado */}
              <g>
                <line
                  x1={PAD.left}
                  y1={yClosed}
                  x2={CHART_W - PAD.right}
                  y2={yClosed}
                  stroke="#0284c7"
                  strokeWidth="1.6"
                  strokeDasharray="6 5"
                />
                <rect
                  x={CHART_W - PAD.right - 92}
                  y={Math.min(PAD.top + PLOT_H - 18, yClosed + 4)}
                  width="90"
                  height="16"
                  rx="8"
                  fill="#f0f9ff"
                />
                <text
                  x={CHART_W - PAD.right - 47}
                  y={Math.min(PAD.top + PLOT_H - 18, yClosed + 4) + 11.5}
                  textAnchor="middle"
                  className="fill-sky-800 text-[10px] font-bold"
                >
                  Cerrado ({closedLimit} cm)
                </text>
              </g>

              {/* Área y línea de distancia */}
              {areaPath && <path d={areaPath} fill="url(#distanceArea)" />}
              {points.length > 1 && (
                <polyline
                  fill="none"
                  stroke="#059669"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  points={polylinePoints}
                />
              )}

              {/* Puntos interactivos */}
              {points.map((pt) => {
                const isActive = activePoint && activePoint.idx === pt.idx;
                return (
                  <g key={pt.idx}>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isActive ? 5.5 : 3.2}
                      fill={isActive ? '#059669' : '#ffffff'}
                      stroke="#059669"
                      strokeWidth={isActive ? 2.5 : 2}
                    />
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r="12"
                      fill="transparent"
                      className="cursor-pointer"
                      onMouseEnter={() => setSelectedIndex(pt.idx)}
                      onClick={() => setSelectedIndex(pt.idx)}
                    />
                  </g>
                );
              })}

              {/* Etiquetas de tiempo en eje X */}
              {points.length > 0 && (
                <>
                  <text
                    x={PAD.left}
                    y={CHART_H - 8}
                    textAnchor="start"
                    className="fill-slate-400 text-[10px] font-medium"
                  >
                    {formatBoliviaClock(points[0].row?.fecha_registro)}
                  </text>
                  {points.length > 2 && (
                    <text
                      x={PAD.left + PLOT_W / 2}
                      y={CHART_H - 8}
                      textAnchor="middle"
                      className="fill-slate-400 text-[10px] font-medium"
                    >
                      {formatBoliviaClock(
                        points[Math.floor(points.length / 2)].row?.fecha_registro
                      )}
                    </text>
                  )}
                  <text
                    x={CHART_W - PAD.right}
                    y={CHART_H - 8}
                    textAnchor="end"
                    className="fill-slate-400 text-[10px] font-medium"
                  >
                    {formatBoliviaClock(
                      points[points.length - 1].row?.fecha_registro
                    )}
                  </text>
                </>
              )}
            </svg>
          </div>
        )}
      </section>

      {/* TABLA DE TELEMETRÍA RESPONSIVA */}
      <section className="rounded-3xl border border-slate-200/80 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 id="telemetry-table-title" className="text-sm font-bold text-slate-900">
            Registro de telemetría
          </h2>
          <span className="text-xs font-medium text-slate-500">
            {lecturas.length} registros
          </span>
        </div>

        {lecturas.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">
            No se encontraron lecturas registradas para este dispositivo.
          </p>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="telemetry-table-title"
            className="telemetry-table-wrapper"
          >
            <table className="telemetry-table text-left text-sm">
              <caption className="sr-only">
                Últimas lecturas de telemetría del Tendedero Inteligente en hora de Bolivia
              </caption>
              <thead className="bg-[#f6f8f7] text-xs font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th scope="col" className="border-b border-slate-200 px-5 py-3">
                    Hora (Bolivia)
                  </th>
                  <th scope="col" className="border-b border-slate-200 px-4 py-3">
                    Lluvia (ADC)
                  </th>
                  <th scope="col" className="border-b border-slate-200 px-4 py-3">
                    Iluminación
                  </th>
                  <th scope="col" className="border-b border-slate-200 px-4 py-3">
                    Distancia
                  </th>
                  <th scope="col" className="border-b border-slate-200 px-5 py-3">
                    Estado
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lecturas.map((r, idx) => {
                  const rain = getRainStatus(r, dispositivo);
                  const light = getLightStatus(r);
                  const dist = getRoofDistance(r);
                  const stateText = formatRawStateLabel(r.estado);
                  const stateLower = String(r.estado ?? '').toLowerCase();

                  const badgeClass =
                    stateLower.includes('fallo') || stateLower.includes('error')
                      ? 'bg-rose-50 text-rose-700 ring-rose-200'
                      : stateLower.includes('extend') || stateLower.includes('abiert')
                        ? 'bg-emerald-50 text-emerald-800 ring-emerald-200'
                        : 'bg-sky-50 text-sky-800 ring-sky-200';

                  return (
                    <tr
                      key={r.id ?? `${r.fecha_registro}-${idx}`}
                      className="transition-colors hover:bg-emerald-50/30"
                    >
                      <th
                        scope="row"
                        title={formatBoliviaTime(r.fecha_registro)}
                        className="whitespace-nowrap px-5 py-3 text-xs font-semibold tabular-nums text-slate-800"
                      >
                        {formatBoliviaClock(r.fecha_registro)}
                      </th>
                      <td className="whitespace-nowrap px-4 py-3 text-xs">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="font-bold tabular-nums text-slate-800">
                            {rain.adc !== null ? rain.adc : '—'}
                          </span>
                          <span className="text-slate-300" aria-hidden="true">
                            ·
                          </span>
                          <span
                            className={`inline-flex rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${
                              rain.code === 'lluvia'
                                ? 'bg-sky-100 text-sky-800'
                                : rain.code === 'seco'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {rain.shortLabel}
                          </span>
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs font-medium text-slate-700">
                        <span
                          className={`inline-flex rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                            light.code === 'luz'
                              ? 'bg-emerald-50 text-emerald-800'
                              : light.code === 'noche'
                                ? 'bg-indigo-50 text-indigo-800'
                                : light.code === 'sombra'
                                  ? 'bg-amber-50 text-amber-800'
                                  : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {light.tableLabel}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs font-bold tabular-nums text-slate-900">
                        {dist !== null ? `${dist.toFixed(1)} cm` : '—'}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-xs">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 font-semibold ring-1 ring-inset ${badgeClass}`}
                        >
                          {stateText}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
