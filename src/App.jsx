import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Navbar from './components/Navbar';
import {
  DISPOSITIVO_ID,
  fetchDeviceSafe,
  fetchOrderedByDevice,
  formatBoliviaClock,
  getRowTimestamp,
  supabase,
} from './lib/supabase';
import AlertasView from './views/AlertasView';
import BitacoraView from './views/BitacoraView';
import CalibracionView from './views/CalibracionView';
import PanelView from './views/PanelView';
import TelemetriaView from './views/TelemetriaView';

const POLL_INTERVAL_MS = 15000;

function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  async function handleLogin(event) {
    event.preventDefault();
    setErrorMsg('');
    setSubmitting(true);

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    setSubmitting(false);

    if (error) {
      if (String(error.message).toLowerCase().includes('invalid login')) {
        setErrorMsg('Correo o contraseña incorrectos. Verifica tus datos e intenta de nuevo.');
      } else {
        setErrorMsg(error.message || 'No se pudo iniciar sesión.');
      }
    }
  }

  return (
    <div className="flex min-h-[100svh] flex-col items-center justify-center bg-[#f6f8f7] px-4 py-8">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-lg shadow-emerald-600/25">
            <svg
              className="h-8 w-8"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 11.5 12 4l9 7.5" />
              <path d="M6 15h12" />
              <path d="M9 15v5M12 15v5.5M15 15v4.5" />
            </svg>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Tendedero Inteligente
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Inicia sesión para monitorear y controlar tu ESP32
          </p>
        </div>

        <main className="rounded-3xl border border-emerald-900/10 bg-white p-6 shadow-xl shadow-emerald-950/5 sm:p-8">
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-semibold text-slate-800"
              >
                Correo electrónico
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                spellCheck={false}
                enterKeyHint="next"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="usuario@ejemplo.com"
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="current-password"
                className="block text-sm font-semibold text-slate-800"
              >
                Contraseña
              </label>
              <div className="relative mt-1.5">
                <input
                  id="current-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  enterKeyHint="done"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="block w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-20 pl-3.5 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  aria-pressed={showPassword}
                  className="absolute inset-y-1.5 right-1.5 rounded-lg px-2.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
                >
                  {showPassword ? 'Ocultar' : 'Mostrar'}
                </button>
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700"
              >
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 flex w-full items-center justify-center rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-sm shadow-emerald-600/25 transition-colors hover:bg-emerald-700 disabled:opacity-60"
            >
              {submitting ? 'Ingresando...' : 'Iniciar sesión'}
            </button>
          </form>
        </main>

        <p className="mt-5 text-center text-xs text-slate-400">
          Acceso protegido mediante Supabase Auth · Dispositivo #{DISPOSITIVO_ID}
        </p>
      </div>
    </div>
  );
}

export default function App() {
  const [authLoading, setAuthLoading] = useState(true);
  const [session, setSession] = useState(null);
  const [perfil, setPerfil] = useState(null);

  const [activeView, setActiveView] = useState('panel');

  const [dispositivo, setDispositivo] = useState(null);
  const [lecturas, setLecturas] = useState([]);
  const [eventos, setEventos] = useState([]);
  const [alertas, setAlertas] = useState([]);

  const [initialDataLoaded, setInitialDataLoaded] = useState(false);
  const [lastSyncAt, setLastSyncAt] = useState(null);
  const [dataError, setDataError] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());

  const [busyControl, setBusyControl] = useState(false);
  const [controlFeedback, setControlFeedback] = useState(null);
  const [busyAlertId, setBusyAlertId] = useState(null);
  const [busyMarkAll, setBusyMarkAll] = useState(false);

  const feedbackTimerRef = useRef(null);

  // Gestión de sesión con Supabase Auth
  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data?.session ?? null);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession ?? null);
      setAuthLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  // Carga del nombre y rol desde "perfiles"
  useEffect(() => {
    if (!session?.user) {
      setPerfil(null);
      return;
    }

    let cancelled = false;

    async function loadProfile() {
      const { data } = await supabase
        .from('perfiles')
        .select('nombre, rol')
        .eq('id', session.user.id)
        .maybeSingle();

      if (cancelled) return;
      setPerfil({
        nombre: data?.nombre || session.user.email?.split('@')[0] || 'Usuario',
        rol: data?.rol || 'usuario',
      });
    }

    loadProfile();
    return () => {
      cancelled = true;
    };
  }, [session?.user]);

  // Refresco individual y completo de las 4 tablas
  const refreshDispositivo = useCallback(async () => {
    const { data, error } = await fetchDeviceSafe();
    if (!error && data) {
      setDispositivo(data);
    }
    return error;
  }, []);

  const refreshLecturas = useCallback(async () => {
    const { data, error } = await fetchOrderedByDevice('lecturas', 40);
    if (!error) {
      setLecturas(data);
    }
    return error;
  }, []);

  const refreshEventos = useCallback(async () => {
    const { data, error } = await fetchOrderedByDevice('eventos', 20);
    if (!error) {
      setEventos(data);
    }
    return error;
  }, []);

  const refreshAlertas = useCallback(async () => {
    const { data, error } = await fetchOrderedByDevice('alertas', 50);
    if (!error) {
      setAlertas(data);
    }
    return error;
  }, []);

  const refreshAll = useCallback(async () => {
    const [errDev, errLec, errEvt, errAlr] = await Promise.all([
      refreshDispositivo(),
      refreshLecturas(),
      refreshEventos(),
      refreshAlertas(),
    ]);

    const firstError = errDev || errLec || errEvt || errAlr;
    if (firstError) {
      setDataError(firstError.message || 'Error al sincronizar datos con Supabase.');
    } else {
      setDataError('');
    }
    setLastSyncAt(new Date());
    setNowMs(Date.now());
    setInitialDataLoaded(true);
  }, [refreshDispositivo, refreshLecturas, refreshEventos, refreshAlertas]);

  // Carga inicial + Supabase Realtime + respaldo cada 15s + visibilitychange
  useEffect(() => {
    if (!session?.user) {
      setInitialDataLoaded(false);
      setDispositivo(null);
      setLecturas([]);
      setEventos([]);
      setAlertas([]);
      return;
    }

    refreshAll();

    const channel = supabase
      .channel(`tendedero-realtime-${DISPOSITIVO_ID}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'dispositivos',
          filter: `id=eq.${DISPOSITIVO_ID}`,
        },
        () => {
          refreshDispositivo();
          setLastSyncAt(new Date());
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'lecturas',
          filter: `dispositivo_id=eq.${DISPOSITIVO_ID}`,
        },
        () => {
          refreshLecturas();
          setLastSyncAt(new Date());
          setNowMs(Date.now());
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'eventos',
          filter: `dispositivo_id=eq.${DISPOSITIVO_ID}`,
        },
        () => {
          refreshEventos();
          setLastSyncAt(new Date());
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'alertas',
          filter: `dispositivo_id=eq.${DISPOSITIVO_ID}`,
        },
        () => {
          refreshAlertas();
          setLastSyncAt(new Date());
        }
      )
      .subscribe();

    const intervalId = window.setInterval(() => {
      refreshAll();
    }, POLL_INTERVAL_MS);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        refreshAll();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      supabase.removeChannel(channel);
    };
  }, [session?.user, refreshAll, refreshDispositivo, refreshLecturas, refreshEventos, refreshAlertas]);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  function showControlFeedback(type, message) {
    setControlFeedback({ type, message });
    if (feedbackTimerRef.current) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setControlFeedback(null);
    }, 5000);
  }

  async function handleSetMode(modo) {
    const nextMode = modo === 'manual' ? 'manual' : 'auto';
    const updatePayload =
      nextMode === 'auto'
        ? { modo: 'auto', accion: 'detener' }
        : { modo: 'manual' };

    setBusyControl(true);
    const { error } = await supabase
      .from('dispositivos')
      .update(updatePayload)
      .eq('id', DISPOSITIVO_ID);

    setBusyControl(false);

    if (error) {
      showControlFeedback('error', error.message || 'No se pudo cambiar el modo.');
      return;
    }

    setDispositivo((prev) => (prev ? { ...prev, ...updatePayload } : prev));
    showControlFeedback(
      'success',
      `Modo actualizado a ${nextMode === 'manual' ? 'Manual' : 'Automático'}.`
    );
    refreshDispositivo();
  }

  async function handleSendAction(accion) {
    setBusyControl(true);
    const { error } = await supabase
      .from('dispositivos')
      .update({ accion })
      .eq('id', DISPOSITIVO_ID);

    setBusyControl(false);

    if (error) {
      showControlFeedback('error', error.message || 'No se pudo enviar la acción.');
      return;
    }

    setDispositivo((prev) => (prev ? { ...prev, accion } : prev));

    const labels = {
      extender: 'Orden enviada: Abrir techo al sol (extender).',
      recoger: 'Orden enviada: Cerrar techo para proteger (recoger).',
      detener: 'Orden enviada: Detener motor / restablecer fallo (detener).',
    };
    showControlFeedback('success', labels[accion] || `Acción "${accion}" enviada.`);
    refreshDispositivo();
  }

  async function handleMarkAlertRead(alertaId) {
    setBusyAlertId(alertaId);
    const { error } = await supabase
      .from('alertas')
      .update({ leida: true })
      .eq('id', alertaId);
    setBusyAlertId(null);

    if (!error) {
      setAlertas((prev) =>
        prev.map((a) => (a.id === alertaId ? { ...a, leida: true } : a))
      );
    }
  }

  async function handleMarkAllAlertsRead() {
    setBusyMarkAll(true);
    const { error } = await supabase
      .from('alertas')
      .update({ leida: true })
      .eq('dispositivo_id', DISPOSITIVO_ID)
      .eq('leida', false);
    setBusyMarkAll(false);

    if (!error) {
      setAlertas((prev) => prev.map((a) => ({ ...a, leida: true })));
    }
  }

  async function handleSaveCalibration(payload) {
    const { error } = await supabase
      .from('dispositivos')
      .update(payload)
      .eq('id', DISPOSITIVO_ID);

    if (!error) {
      setDispositivo((prev) => (prev ? { ...prev, ...payload } : prev));
      refreshDispositivo();
    }
    return { error };
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setActiveView('panel');
  }

  const latestLectura = lecturas[0] ?? null;

  const isOnline = useMemo(() => {
    const latestTs =
      latestLectura?.fecha_registro ??
      getRowTimestamp(latestLectura) ??
      dispositivo?.actualizado_en;
    if (!latestTs) return false;
    const parsed = new Date(latestTs).getTime();
    if (Number.isNaN(parsed)) return false;
    const intervalMs = Number(dispositivo?.intervalo_envio_ms ?? 5000);
    const thresholdMs = Math.max(45000, intervalMs * 4);
    return nowMs - parsed <= thresholdMs;
  }, [latestLectura, dispositivo?.actualizado_en, dispositivo?.intervalo_envio_ms, nowMs]);

  const unreadCount = useMemo(
    () => alertas.filter((a) => !a.leida).length,
    [alertas]
  );

  function handleNavigate(nextView) {
    setActiveView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  if (authLoading) {
    return (
      <div className="flex min-h-[100svh] items-center justify-center bg-[#f6f8f7]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-emerald-200 border-t-emerald-600" />
          <p className="text-sm font-semibold text-slate-600">Cargando sesión...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return <LoginScreen />;
  }

  return (
    <div className="flex min-h-[100svh] flex-col bg-[#f6f8f7]">
      <Navbar
        activeView={activeView}
        onNavigate={handleNavigate}
        isOnline={isOnline}
        unreadCount={unreadCount}
        perfil={perfil}
        onLogout={handleLogout}
        deviceName={dispositivo?.nombre}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {dataError && (
          <div
            role="alert"
            className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900"
          >
            <span>Aviso de sincronización: {dataError}</span>
            <button
              type="button"
              onClick={refreshAll}
              className="rounded-lg bg-amber-200/70 px-2.5 py-1 text-xs font-bold text-amber-950 hover:bg-amber-200"
            >
              Reintentar
            </button>
          </div>
        )}

        {!initialDataLoaded ? (
          <div className="space-y-4">
            <div className="h-48 animate-pulse rounded-3xl bg-emerald-900/10" />
            <div className="grid gap-4 md:grid-cols-3">
              <div className="h-40 animate-pulse rounded-2xl bg-slate-200/70" />
              <div className="h-40 animate-pulse rounded-2xl bg-slate-200/70" />
              <div className="h-40 animate-pulse rounded-2xl bg-slate-200/70" />
            </div>
          </div>
        ) : (
          <>
            {activeView === 'panel' && (
              <PanelView
                dispositivo={dispositivo}
                latestLectura={latestLectura}
                onSetMode={handleSetMode}
                onSendAction={handleSendAction}
                busyControl={busyControl}
                controlFeedback={controlFeedback}
              />
            )}

            {activeView === 'telemetria' && (
              <TelemetriaView lecturas={lecturas} dispositivo={dispositivo} />
            )}

            {activeView === 'bitacora' && <BitacoraView eventos={eventos} />}

            {activeView === 'alertas' && (
              <AlertasView
                alertas={alertas}
                unreadCount={unreadCount}
                onMarkRead={handleMarkAlertRead}
                onMarkAllRead={handleMarkAllAlertsRead}
                busyAlertId={busyAlertId}
                busyMarkAll={busyMarkAll}
              />
            )}

            {activeView === 'calibracion' && (
              <CalibracionView
                dispositivo={dispositivo}
                onSaveCalibration={handleSaveCalibration}
              />
            )}
          </>
        )}
      </main>

      <footer className="border-t border-slate-200/70 bg-white/70 py-4 text-xs text-slate-500">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 sm:px-6">
          <span>
            Tendedero Inteligente IoT · Dispositivo #{DISPOSITIVO_ID}
          </span>
          <div className="flex items-center gap-3">
            <span>
              Sincronización:{' '}
              <strong className="font-semibold tabular-nums text-slate-700">
                {lastSyncAt ? formatBoliviaClock(lastSyncAt) : '—'}
              </strong>{' '}
              (BO)
            </span>
            <button
              type="button"
              onClick={refreshAll}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-slate-700 transition-colors hover:border-emerald-300 hover:text-emerald-700"
            >
              Actualizar
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
