import {
  formatBoliviaTime,
  getLightStatus,
  getRainStatus,
  getRoofDistance,
  getRoofOpenPercent,
  getRowTimestamp,
  getStateMeta,
} from '../lib/supabase';

function RoofSchematic({ pct, tone }) {
  const safePct = pct === null || pct === undefined ? 0 : pct;
  // Cuando pct = 100 (techo abierto al sol), la cubierta retráctil se pliega a la izquierda
  // dejando la ropa expuesta. Cuando pct = 0 (cerrado), la cubierta cubre el 100% del tendedero.
  const coverWidth = Math.max(12, Math.round(148 * (1 - safePct / 100)));
  const isFault = tone === 'fault';
  const isOpen = tone === 'open';

  return (
    <div className="rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-sm">
      <div className="mb-2 flex items-center justify-between text-xs font-semibold text-white/90">
        <span>Apertura del techo</span>
        <span className="rounded-full bg-white/20 px-2.5 py-0.5 font-bold tabular-nums text-white">
          {pct !== null ? `${pct}% abierto` : '—'}
        </span>
      </div>

      {/* Ilustración vectorial intuitiva del tendedero y techo retráctil */}
      <svg
        viewBox="0 0 220 78"
        className="mb-3 h-20 w-full"
        role="img"
        aria-label={`Ilustración del techo al ${safePct}% de apertura`}
      >
        {/* Sol o nube según estado */}
        {isOpen && !isFault ? (
          <g>
            <circle cx="190" cy="18" r="8" fill="#FEF08A" />
            <g stroke="#FEF08A" strokeWidth="2" strokeLinecap="round">
              <line x1="190" y1="4" x2="190" y2="7" />
              <line x1="190" y1="29" x2="190" y2="32" />
              <line x1="176" y1="18" x2="179" y2="18" />
              <line x1="201" y1="18" x2="204" y2="18" />
            </g>
          </g>
        ) : (
          <g fill="rgba(255,255,255,0.75)">
            <circle cx="182" cy="18" r="6" />
            <circle cx="190" cy="15" r="7" />
            <circle cx="198" cy="18" r="5" />
            <rect x="180" y="18" width="20" height="6" rx="3" />
          </g>
        )}

        {/* Estructura y postes del tendedero */}
        <line x1="24" y1="26" x2="24" y2="70" stroke="rgba(255,255,255,0.85)" strokeWidth="3" strokeLinecap="round" />
        <line x1="172" y1="26" x2="172" y2="70" stroke="rgba(255,255,255,0.85)" strokeWidth="3" strokeLinecap="round" />
        {/* Riel superior */}
        <line x1="20" y1="26" x2="176" y2="26" stroke="rgba(255,255,255,0.45)" strokeWidth="3" strokeLinecap="round" strokeDasharray="4 4" />

        {/* Cuerda y prendas */}
        <line x1="26" y1="44" x2="170" y2="44" stroke="rgba(255,255,255,0.7)" strokeWidth="1.8" />
        <rect x="44" y="45" width="18" height="19" rx="3" fill="rgba(255,255,255,0.85)" />
        <rect x="74" y="45" width="22" height="22" rx="3" fill="rgba(255,255,255,0.7)" />
        <rect x="108" y="45" width="18" height="18" rx="3" fill="rgba(255,255,255,0.85)" />
        <rect x="136" y="45" width="16" height="20" rx="3" fill="rgba(255,255,255,0.72)" />

        {/* Techo retráctil móvil */}
        <rect
          x="24"
          y="20"
          width={coverWidth}
          height="11"
          rx="5.5"
          fill="#FFFFFF"
          className="transition-all duration-500"
        />
        {/* Tope frontal del riel */}
        <circle
          cx={24 + coverWidth}
          cy="25.5"
          r="4"
          fill={isFault ? '#FCA5A5' : '#A7F3D0'}
          className="transition-all duration-500"
        />
      </svg>

      {/* Barra de apertura */}
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/20">
        <div
          className="h-full rounded-full bg-white transition-all duration-500"
          style={{ width: `${safePct}%` }}
        />
      </div>
      <div className="mt-1.5 flex items-center justify-between text-[11px] font-medium text-white/80">
        <span>0% Cerrado</span>
        <span>100% Abierto al sol</span>
      </div>
    </div>
  );
}

export default function PanelView({
  dispositivo,
  latestLectura,
  onSetMode,
  onSendAction,
  busyControl,
  controlFeedback,
}) {
  const distanciaCm = getRoofDistance(latestLectura);
  const pctAbierto = getRoofOpenPercent(distanciaCm, dispositivo);
  const rawEstado = latestLectura?.estado ?? dispositivo?.estado ?? null;
  const stateMeta = getStateMeta(rawEstado, pctAbierto);
  const rain = getRainStatus(latestLectura, dispositivo);
  const light = getLightStatus(latestLectura);
  const lastUpdated =
    latestLectura?.fecha_registro ??
    getRowTimestamp(latestLectura) ??
    dispositivo?.actualizado_en ??
    null;

  const modoRaw = String(dispositivo?.modo ?? 'automatico').toLowerCase();
  const isManual = modoRaw === 'manual';
  const currentAction = dispositivo?.accion ? String(dispositivo.accion).toLowerCase() : null;

  const heroStyles =
    stateMeta.tone === 'fault'
      ? 'from-rose-600 via-red-600 to-red-700 shadow-rose-600/20'
      : stateMeta.tone === 'open'
        ? 'from-emerald-600 via-emerald-500 to-teal-500 shadow-emerald-600/20'
        : 'from-sky-700 via-blue-600 to-indigo-600 shadow-blue-700/20';

  const rainAdcPercent =
    rain.adc !== null ? Math.max(0, Math.min(100, Math.round((rain.adc / 4095) * 100))) : 0;

  return (
    <div className="space-y-6">
      {/* HERO VISUAL DE ESTADO */}
      <section
        aria-label="Estado actual del techo"
        className={`relative overflow-hidden rounded-3xl bg-gradient-to-br p-6 text-white shadow-xl sm:p-8 ${heroStyles}`}
      >
        <div
          className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl"
          aria-hidden="true"
        />
        <div className="relative grid gap-6 lg:grid-cols-[1.25fr_0.95fr] lg:items-center">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-white backdrop-blur-sm">
                <span className="h-2 w-2 rounded-full bg-white" />
                {stateMeta.shortLabel}
              </span>
              <span className="inline-flex items-center rounded-full bg-black/15 px-3 py-1 text-xs font-semibold text-white/95">
                Modo {isManual ? 'Manual' : 'Automático'}
              </span>
              {currentAction && currentAction !== 'ninguna' && (
                <span className="inline-flex items-center rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white/95">
                  Última orden: {currentAction}
                </span>
              )}
            </div>

            <div>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                {stateMeta.heroTitle}
              </h1>
              <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-white/90 sm:text-base">
                {stateMeta.heroSubtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-1 text-xs font-medium text-white/85">
              <span>
                Última lectura (Bolivia):{' '}
                <strong className="font-semibold text-white">
                  {formatBoliviaTime(lastUpdated)}
                </strong>
              </span>
              {distanciaCm !== null && (
                <span>
                  Posición actual:{' '}
                  <strong className="font-semibold tabular-nums text-white">
                    {distanciaCm.toFixed(1)} cm
                  </strong>
                </span>
              )}
            </div>
          </div>

          <RoofSchematic pct={pctAbierto} tone={stateMeta.tone} />
        </div>
      </section>

      {/* PANEL DE CONTROL (2 BLOQUES: MODO + ACCIONES MANUALES) */}
      <section aria-label="Panel de control" className="grid gap-4 lg:grid-cols-2">
        {/* Bloque 1: Modo de operación */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-4">
            <h2 className="text-base font-bold text-slate-900">Modo de operación</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Elige si el ESP32 decide automáticamente o responde solo a tus órdenes manuales.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3" role="group" aria-label="Selector de modo">
            <button
              type="button"
              disabled={busyControl}
              onClick={() => onSetMode('automatico')}
              aria-pressed={!isManual}
              className={`flex flex-col items-start gap-1 rounded-2xl border p-4 text-left transition-all disabled:opacity-60 ${
                !isManual
                  ? 'border-emerald-600 bg-emerald-50/80 text-emerald-950 shadow-sm ring-1 ring-emerald-600'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-slate-50'
              }`}
            >
              <span className="flex w-full items-center justify-between">
                <span className="text-sm font-bold">Automático</span>
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    !isManual ? 'bg-emerald-600' : 'bg-slate-300'
                  }`}
                />
              </span>
              <span className="text-xs text-slate-500">
                Protege por lluvia y noche de forma autónoma
              </span>
            </button>

            <button
              type="button"
              disabled={busyControl}
              onClick={() => onSetMode('manual')}
              aria-pressed={isManual}
              className={`flex flex-col items-start gap-1 rounded-2xl border p-4 text-left transition-all disabled:opacity-60 ${
                isManual
                  ? 'border-emerald-600 bg-emerald-50/80 text-emerald-950 shadow-sm ring-1 ring-emerald-600'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-slate-50'
              }`}
            >
              <span className="flex w-full items-center justify-between">
                <span className="text-sm font-bold">Manual</span>
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    isManual ? 'bg-emerald-600' : 'bg-slate-300'
                  }`}
                />
              </span>
              <span className="text-xs text-slate-500">
                Control directo del motor desde este panel
              </span>
            </button>
          </div>
        </div>

        {/* Bloque 2: Acciones manuales */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">Acciones manuales</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Envía comandos directos al ESP32 o restablece un estado de fallo.
              </p>
            </div>
            {!isManual && (
              <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                Modo Automático activo
              </span>
            )}
          </div>

          <div className="grid gap-2.5 sm:grid-cols-3">
            <button
              type="button"
              disabled={busyControl}
              onClick={() => onSendAction('extender')}
              className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3.5 py-3 text-sm font-bold text-white shadow-sm shadow-emerald-600/20 transition-all hover:bg-emerald-700 active:scale-[0.99] disabled:opacity-60 sm:flex-col sm:py-3.5 sm:text-center"
            >
              <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2" />
              </svg>
              <span className="leading-tight">Abrir techo al sol</span>
            </button>

            <button
              type="button"
              disabled={busyControl}
              onClick={() => onSendAction('recoger')}
              className="flex items-center justify-center gap-2 rounded-xl bg-sky-600 px-3.5 py-3 text-sm font-bold text-white shadow-sm shadow-sky-600/20 transition-all hover:bg-sky-700 active:scale-[0.99] disabled:opacity-60 sm:flex-col sm:py-3.5 sm:text-center"
            >
              <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
              <span className="leading-tight">Cerrar techo proteger</span>
            </button>

            <button
              type="button"
              disabled={busyControl}
              onClick={() => onSendAction('detener')}
              className="flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm font-bold text-rose-700 transition-all hover:bg-rose-100 active:scale-[0.99] disabled:opacity-60 sm:flex-col sm:py-3.5 sm:text-center"
            >
              <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="6" y="6" width="12" height="12" rx="2" />
              </svg>
              <span className="leading-tight">Detener / Restablecer fallo</span>
            </button>
          </div>

          {controlFeedback && (
            <p
              role="status"
              className={`mt-3 rounded-xl px-3 py-2 text-xs font-semibold ${
                controlFeedback.type === 'error'
                  ? 'bg-rose-50 text-rose-700'
                  : 'bg-emerald-50 text-emerald-800'
              }`}
            >
              {controlFeedback.message}
            </p>
          )}
        </div>
      </section>

      {/* 3 TARJETAS DE SENSORES REALES (SIN TEMPERATURA NI HUMEDAD) */}
      <section aria-label="Sensores en tiempo real">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
            Sensores activos (3)
          </h2>
          <span className="text-xs font-medium text-slate-400">Lectura directa del ESP32</span>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {/* 1. Lluvia (HW-028 · GPIO 34) */}
          <article className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-slate-500">Lluvia</p>
                  <p className="mt-0.5 text-[11px] font-medium text-slate-400">
                    HW-028 · GPIO 34
                  </p>
                </div>
                <span
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                    rain.code === 'lluvia'
                      ? 'bg-sky-100 text-sky-700'
                      : rain.code === 'seco'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-amber-100 text-amber-700'
                  }`}
                >
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
                  </svg>
                </span>
              </div>

              <div className="mt-4 flex items-baseline justify-between gap-2">
                <p
                  className={`text-lg font-bold ${
                    rain.code === 'lluvia'
                      ? 'text-sky-700'
                      : rain.code === 'seco'
                        ? 'text-emerald-700'
                        : 'text-amber-700'
                  }`}
                >
                  {rain.label}
                </p>
                <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-bold tabular-nums text-slate-700">
                  {rain.adc !== null ? `${rain.adc} ADC` : 'Sin lectura'}
                </span>
              </div>

              <p className="mt-1 text-xs text-slate-500">{rain.detail}</p>
            </div>

            <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    rain.code === 'lluvia' ? 'bg-sky-500' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${rainAdcPercent}%` }}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-medium text-slate-500">
                <span>
                  Lluvia {rain.lluviaMenor ? '≤' : '≥'}{' '}
                  <strong className="tabular-nums text-slate-700">{rain.umbralLluvia}</strong>
                </span>
                <span>
                  Seco {rain.lluviaMenor ? '≥' : '≤'}{' '}
                  <strong className="tabular-nums text-slate-700">{rain.umbralSeco}</strong>
                </span>
              </div>
            </div>
          </article>

          {/* 2. Iluminación (LDR · GPIO 35) */}
          <article className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-slate-500">Iluminación</p>
                  <p className="mt-0.5 text-[11px] font-medium text-slate-400">
                    LDR · GPIO 35
                  </p>
                </div>
                <span
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                    light.code === 'luz'
                      ? 'bg-amber-100 text-amber-600'
                      : light.code === 'sombra'
                        ? 'bg-slate-100 text-slate-600'
                        : 'bg-indigo-100 text-indigo-700'
                  }`}
                >
                  {light.code === 'noche' ? (
                    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                    </svg>
                  ) : light.code === 'sombra' ? (
                    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
                    </svg>
                  ) : (
                    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <circle cx="12" cy="12" r="4" />
                      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                    </svg>
                  )}
                </span>
              </div>

              <div className="mt-4 flex items-baseline justify-between gap-2">
                <p
                  className={`text-lg font-bold ${
                    light.code === 'luz'
                      ? 'text-emerald-700'
                      : light.code === 'sombra'
                        ? 'text-amber-700'
                        : light.code === 'noche'
                          ? 'text-indigo-700'
                          : 'text-slate-600'
                  }`}
                >
                  {light.label}
                </p>
                <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-bold tabular-nums text-slate-700">
                  {light.ldrValue !== null ? `LDR = ${light.ldrValue}` : 'LDR = —'}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">{light.detail}</p>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-1.5 border-t border-slate-100 pt-3 text-center text-[11px] font-semibold">
              <span
                className={`rounded-lg py-1 ${
                  light.code === 'luz'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-slate-50 text-slate-400'
                }`}
              >
                Hay luz
              </span>
              <span
                className={`rounded-lg py-1 ${
                  light.code === 'sombra'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-slate-50 text-slate-400'
                }`}
              >
                Sombra
              </span>
              <span
                className={`rounded-lg py-1 ${
                  light.code === 'noche'
                    ? 'bg-indigo-100 text-indigo-800'
                    : 'bg-slate-50 text-slate-400'
                }`}
              >
                Noche 60 s+
              </span>
            </div>
          </article>

          {/* 3. Posición del techo (HC-SR04 · GPIO 26/18) */}
          <article className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-slate-500">Posición del techo</p>
                  <p className="mt-0.5 text-[11px] font-medium text-slate-400">
                    HC-SR04 · GPIO 26/18
                  </p>
                </div>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M21 6H3" />
                    <path d="M21 18H3" />
                    <path d="M12 6v12" />
                    <path d="m9 9 3-3 3 3" />
                    <path d="m9 15 3 3 3-3" />
                  </svg>
                </span>
              </div>

              <div className="mt-4 flex items-baseline justify-between gap-2">
                <p className="text-2xl font-extrabold tabular-nums text-slate-900">
                  {distanciaCm !== null ? `${distanciaCm.toFixed(1)} cm` : '— cm'}
                </p>
                <span className="rounded-lg bg-emerald-50 px-2 py-0.5 text-xs font-bold tabular-nums text-emerald-700">
                  {pctAbierto !== null ? `${pctAbierto}%` : '—'}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Medición ultrasónica respecto al tope de referencia
              </p>
            </div>

            <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                  style={{ width: `${pctAbierto ?? 0}%` }}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-medium text-slate-500">
                <span>
                  Cerrado:{' '}
                  <strong className="tabular-nums text-slate-700">
                    {dispositivo?.distancia_retraida_cm ?? '—'} cm
                  </strong>
                </span>
                <span>
                  Abierto:{' '}
                  <strong className="tabular-nums text-slate-700">
                    {dispositivo?.umbral_distancia_cm ?? '—'} cm
                  </strong>
                </span>
              </div>
            </div>
          </article>
        </div>
      </section>
    </div>
  );
}
