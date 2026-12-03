import { useEffect, useState } from 'react';

function buildFormState(dispositivo) {
  return {
    umbral_lluvia: String(dispositivo?.umbral_lluvia ?? 2200),
    umbral_seco: String(dispositivo?.umbral_seco ?? 2600),
    umbral_distancia_cm: String(dispositivo?.umbral_distancia_cm ?? 12),
    distancia_retraida_cm: String(dispositivo?.distancia_retraida_cm ?? 3),
    tiempo_extension_ms: String(dispositivo?.tiempo_extension_ms ?? 15000),
    tiempo_recogida_ms: String(dispositivo?.tiempo_recogida_ms ?? 15000),
    intervalo_envio_ms: String(dispositivo?.intervalo_envio_ms ?? 5000),
  };
}

export default function CalibracionView({ dispositivo, onSaveCalibration }) {
  const [form, setForm] = useState(() => buildFormState(dispositivo));
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (dispositivo) {
      setForm(buildFormState(dispositivo));
    }
  }, [dispositivo]);

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (feedback) setFeedback(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFeedback(null);

    const payload = {
      umbral_lluvia: Number(form.umbral_lluvia),
      umbral_seco: Number(form.umbral_seco),
      lluvia_menor: true,
      umbral_distancia_cm: Number(form.umbral_distancia_cm),
      distancia_retraida_cm: Number(form.distancia_retraida_cm),
      tiempo_extension_ms: Number(form.tiempo_extension_ms),
      tiempo_recogida_ms: Number(form.tiempo_recogida_ms),
      intervalo_envio_ms: Number(form.intervalo_envio_ms),
    };

    const numericKeys = Object.keys(payload).filter((k) => k !== 'lluvia_menor');
    for (const key of numericKeys) {
      if (!Number.isFinite(payload[key]) || payload[key] < 0) {
        setFeedback({
          type: 'error',
          message: `Revisa el campo "${key}": ingresa un valor numérico válido.`,
        });
        return;
      }
    }

    if (payload.umbral_distancia_cm === payload.distancia_retraida_cm) {
      setFeedback({
        type: 'error',
        message:
          'Las distancias de techo abierto y retraído deben ser distintas para calcular la apertura.',
      });
      return;
    }

    setSaving(true);
    const result = await onSaveCalibration(payload);
    setSaving(false);

    if (result?.error) {
      setFeedback({
        type: 'error',
        message: result.error.message || 'No se pudo guardar la calibración.',
      });
    } else {
      setFeedback({
        type: 'success',
        message: 'Calibración guardada correctamente. El ESP32 aplicará los nuevos valores.',
      });
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          Calibración técnica
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Ajusta los umbrales de sensores, recorrido del techo y tiempos de seguridad almacenados en la tabla dispositivos.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Grupo 1: Sensor de lluvia */}
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-4 border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-emerald-800">
              Sensor de lluvia (HW-028 · GPIO 34)
            </h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="umbral_lluvia"
                className="block text-sm font-semibold text-slate-800"
              >
                Umbral de lluvia (ADC)
              </label>
              <input
                id="umbral_lluvia"
                name="umbral_lluvia"
                type="number"
                inputMode="numeric"
                min="0"
                max="4095"
                step="1"
                required
                value={form.umbral_lluvia}
                onChange={(e) => handleChange('umbral_lluvia', e.target.value)}
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold tabular-nums text-slate-900 shadow-xs focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
              />
              <p className="mt-1.5 text-xs text-slate-500">
                Valor ADC (0–4095) a partir del cual el sistema confirma lluvia y cierra el techo.
              </p>
            </div>

            <div>
              <label
                htmlFor="umbral_seco"
                className="block text-sm font-semibold text-slate-800"
              >
                Umbral seco (ADC)
              </label>
              <input
                id="umbral_seco"
                name="umbral_seco"
                type="number"
                inputMode="numeric"
                min="0"
                max="4095"
                step="1"
                required
                value={form.umbral_seco}
                onChange={(e) => handleChange('umbral_seco', e.target.value)}
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold tabular-nums text-slate-900 shadow-xs focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
              />
              <p className="mt-1.5 text-xs text-slate-500">
                Valor ADC para considerar la placa seca (histéresis para evitar ciclos repetidos).
              </p>
            </div>
          </div>
        </section>

        {/* Grupo 2: Recorrido del techo */}
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-4 border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-emerald-800">
              Recorrido ultrasónico (HC-SR04 · GPIO 26/18)
            </h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="umbral_distancia_cm"
                className="block text-sm font-semibold text-slate-800"
              >
                Distancia techo abierto (cm)
              </label>
              <input
                id="umbral_distancia_cm"
                name="umbral_distancia_cm"
                type="number"
                inputMode="decimal"
                min="0"
                max="100"
                step="0.1"
                required
                value={form.umbral_distancia_cm}
                onChange={(e) => handleChange('umbral_distancia_cm', e.target.value)}
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold tabular-nums text-slate-900 shadow-xs focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
              />
              <p className="mt-1.5 text-xs text-slate-500">
                Lectura en centímetros del sensor HC-SR04 cuando el techo está completamente abierto (100%).
              </p>
            </div>

            <div>
              <label
                htmlFor="distancia_retraida_cm"
                className="block text-sm font-semibold text-slate-800"
              >
                Distancia techo cerrado / retraído (cm)
              </label>
              <input
                id="distancia_retraida_cm"
                name="distancia_retraida_cm"
                type="number"
                inputMode="decimal"
                min="0"
                max="100"
                step="0.1"
                required
                value={form.distancia_retraida_cm}
                onChange={(e) => handleChange('distancia_retraida_cm', e.target.value)}
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold tabular-nums text-slate-900 shadow-xs focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
              />
              <p className="mt-1.5 text-xs text-slate-500">
                Lectura en centímetros del sensor HC-SR04 cuando el techo está completamente cerrado protegiendo (0%).
              </p>
            </div>
          </div>
        </section>

        {/* Grupo 3: Tiempos de motor y telemetría */}
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-4 border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-emerald-800">
              Tiempos del motor y envío de datos
            </h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-3">
            <div>
              <label
                htmlFor="tiempo_extension_ms"
                className="block text-sm font-semibold text-slate-800"
              >
                Tiempo máx. extensión (ms)
              </label>
              <input
                id="tiempo_extension_ms"
                name="tiempo_extension_ms"
                type="number"
                inputMode="numeric"
                min="1000"
                step="500"
                required
                value={form.tiempo_extension_ms}
                onChange={(e) => handleChange('tiempo_extension_ms', e.target.value)}
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold tabular-nums text-slate-900 shadow-xs focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
              />
              <p className="mt-1.5 text-xs text-slate-500">
                Tiempo límite en milisegundos para abrir el techo antes de disparar fallo por seguridad.
              </p>
            </div>

            <div>
              <label
                htmlFor="tiempo_recogida_ms"
                className="block text-sm font-semibold text-slate-800"
              >
                Tiempo máx. recogida (ms)
              </label>
              <input
                id="tiempo_recogida_ms"
                name="tiempo_recogida_ms"
                type="number"
                inputMode="numeric"
                min="1000"
                step="500"
                required
                value={form.tiempo_recogida_ms}
                onChange={(e) => handleChange('tiempo_recogida_ms', e.target.value)}
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold tabular-nums text-slate-900 shadow-xs focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
              />
              <p className="mt-1.5 text-xs text-slate-500">
                Tiempo límite en milisegundos para cerrar el techo antes de detener el motor por fallo.
              </p>
            </div>

            <div>
              <label
                htmlFor="intervalo_envio_ms"
                className="block text-sm font-semibold text-slate-800"
              >
                Intervalo de envío (ms)
              </label>
              <input
                id="intervalo_envio_ms"
                name="intervalo_envio_ms"
                type="number"
                inputMode="numeric"
                min="1000"
                step="500"
                required
                value={form.intervalo_envio_ms}
                onChange={(e) => handleChange('intervalo_envio_ms', e.target.value)}
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold tabular-nums text-slate-900 shadow-xs focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
              />
              <p className="mt-1.5 text-xs text-slate-500">
                Frecuencia con la que el ESP32 sube nuevas lecturas de sensores a Supabase (ej. 5000 ms = 5 s).
              </p>
            </div>
          </div>
        </section>

        {feedback && (
          <div
            role="status"
            className={`rounded-2xl border px-4 py-3 text-sm font-semibold ${
              feedback.type === 'error'
                ? 'border-rose-200 bg-rose-50 text-rose-700'
                : 'border-emerald-200 bg-emerald-50 text-emerald-800'
            }`}
          >
            {feedback.message}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            disabled={saving}
            onClick={() => {
              setForm(buildFormState(dispositivo));
              setFeedback(null);
            }}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
          >
            Restaurar valores
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm shadow-emerald-600/25 transition-colors hover:bg-emerald-700 disabled:opacity-60"
          >
            {saving ? 'Guardando cambios...' : 'Guardar calibración'}
          </button>
        </div>
      </form>
    </div>
  );
}
