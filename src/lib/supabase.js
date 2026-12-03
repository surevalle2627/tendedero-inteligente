import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL = 'https://vbbdvoessiqpxptvhlyg.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY =
  'sb_publishable_k1Ak-BxuvLyC7PWINsr0mw_VDDniL3J';

export const DISPOSITIVO_ID = 1;

/**
 * Columnas explícitas de la tabla "dispositivos" EXCLUYENDO "clave_dispositivo".
 */
export const DEVICE_COLS = [
  'id',
  'nombre',
  'modo',
  'accion',
  'estado',
  'umbral_lluvia',
  'umbral_seco',
  'lluvia_menor',
  'umbral_distancia_cm',
  'distancia_retraida_cm',
  'tiempo_extension_ms',
  'tiempo_recogida_ms',
  'intervalo_envio_ms',
  'actualizado_en',
  'creado_en',
].join(', ');

export const LECTURAS_COLS = [
  'id',
  'dispositivo_id',
  'fecha_registro',
  'lluvia',
  'luz',
  'oscuro',
  'distancia',
  'lloviendo',
  'estado',
  'motivo',
  'modo',
  'limite',
].join(', ');

const TABLE_SELECT_COLS = {
  lecturas: LECTURAS_COLS,
  alertas: 'id, dispositivo_id, tipo, severidad, mensaje, leida, creada_en',
  eventos: 'id, dispositivo_id, estado_anterior, estado_nuevo, motivo, fecha_cambio',
};

const TABLE_ORDER_COL = {
  lecturas: 'fecha_registro',
  alertas: 'creada_en',
  eventos: 'fecha_cambio',
};

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
});

const BOLIVIA_TZ = 'America/La_Paz';

const boDateTimeFormatter = new Intl.DateTimeFormat('es-BO', {
  timeZone: BOLIVIA_TZ,
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

const boTimeFormatter = new Intl.DateTimeFormat('es-BO', {
  timeZone: BOLIVIA_TZ,
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

export function formatBoliviaTime(value) {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return boDateTimeFormatter.format(date);
}

export function formatBoliviaClock(value) {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return boTimeFormatter.format(date);
}

export function getRowTimestamp(row) {
  if (!row) return null;
  return (
    row.fecha_registro ??
    row.fecha_cambio ??
    row.creada_en ??
    row.creado_en ??
    row.actualizado_en ??
    row.created_at ??
    null
  );
}

export function getRoofDistance(lectura) {
  if (!lectura) return null;
  const raw = lectura.distancia ?? lectura.distancia_cm;
  if (raw === null || raw === undefined || raw === '') return null;
  const num = Number(raw);
  return Number.isFinite(num) ? num : null;
}

export function getRoofOpenPercent(distanciaCm, dispositivo) {
  if (distanciaCm === null || distanciaCm === undefined) return null;
  const closed = Number(dispositivo?.distancia_retraida_cm ?? 3);
  const open = Number(dispositivo?.umbral_distancia_cm ?? 12);
  if (!Number.isFinite(closed) || !Number.isFinite(open) || open === closed) {
    return 0;
  }
  const pct = ((distanciaCm - closed) / (open - closed)) * 100;
  return Math.round(Math.max(0, Math.min(100, pct)));
}

/**
 * Interpreta los campos reales de "lecturas":
 * - lectura.lluvia (entero 0-4095)
 * - lectura.lloviendo (boolean)
 */
export function getRainStatus(lectura, dispositivo) {
  const rawAdc = lectura?.lluvia;
  const adc =
    rawAdc !== null &&
    rawAdc !== undefined &&
    rawAdc !== '' &&
    typeof rawAdc !== 'boolean'
      ? Number(rawAdc)
      : null;
  const validAdc = adc !== null && Number.isFinite(adc) ? adc : null;

  const umbralLluvia = Number(dispositivo?.umbral_lluvia ?? 2200);
  const umbralSeco = Number(dispositivo?.umbral_seco ?? 2600);
  const lluviaMenor =
    dispositivo?.lluvia_menor === undefined ? true : Boolean(dispositivo.lluvia_menor);

  const explicitRain =
    typeof lectura?.lloviendo === 'boolean' ? lectura.lloviendo : null;

  if (validAdc === null && explicitRain === null) {
    return {
      code: 'sin_datos',
      label: 'Sin lectura',
      shortLabel: 'Sin datos',
      detail: 'Esperando datos del sensor HW-028',
      adc: null,
      umbralLluvia,
      umbralSeco,
      lluviaMenor,
    };
  }

  let isRain = explicitRain;
  let isDry = explicitRain === false;

  if (isRain === null && validAdc !== null) {
    if (lluviaMenor) {
      if (validAdc <= umbralLluvia) {
        isRain = true;
        isDry = false;
      } else if (validAdc >= umbralSeco) {
        isRain = false;
        isDry = true;
      }
    } else {
      if (validAdc >= umbralLluvia) {
        isRain = true;
        isDry = false;
      } else if (validAdc <= umbralSeco) {
        isRain = false;
        isDry = true;
      }
    }
  }

  if (isRain === true) {
    return {
      code: 'lluvia',
      label: 'Lluvia detectada',
      shortLabel: 'Lluvia',
      detail: 'Sensor activo por presencia de agua',
      adc: validAdc,
      umbralLluvia,
      umbralSeco,
      lluviaMenor,
    };
  }

  if (isDry === true) {
    return {
      code: 'seco',
      label: 'Sin lluvia (Seco)',
      shortLabel: 'Seco',
      detail: 'Superficie seca en condiciones normales',
      adc: validAdc,
      umbralLluvia,
      umbralSeco,
      lluviaMenor,
    };
  }

  return {
    code: 'intermedio',
    label: 'Transición',
    shortLabel: 'Transición',
    detail: 'Lectura dentro de la banda de histéresis',
    adc: validAdc,
    umbralLluvia,
    umbralSeco,
    lluviaMenor,
  };
}

/**
 * Interpreta los campos reales de "lecturas":
 * - lectura.luz (0 o 1)
 * - lectura.oscuro (boolean: true cuando lleva 60 s+ en oscuridad)
 */
export function getLightStatus(lectura) {
  if (!lectura) {
    return {
      code: 'sin_datos',
      label: 'Sin lectura',
      tableLabel: '—',
      ldrValue: null,
      detail: 'Esperando datos del sensor LDR',
    };
  }

  const rawLuz = lectura.luz;
  let ldrValue = null;
  if (rawLuz === 1 || rawLuz === '1' || rawLuz === true) {
    ldrValue = 1;
  } else if (rawLuz === 0 || rawLuz === '0' || rawLuz === false) {
    ldrValue = 0;
  }

  const esOscuro = Boolean(lectura.oscuro);

  if (ldrValue === 1) {
    return {
      code: 'luz',
      label: 'Hay luz',
      tableLabel: 'Luz (1)',
      ldrValue: 1,
      detail: 'Iluminación suficiente para secado',
    };
  }

  if (ldrValue === 0 && esOscuro) {
    return {
      code: 'noche',
      label: 'Noche 60 s+',
      tableLabel: 'Noche (0)',
      ldrValue: 0,
      detail: 'Oscuridad sostenida confirmada (> 60 s)',
    };
  }

  if (ldrValue === 0) {
    return {
      code: 'sombra',
      label: 'Sombra',
      tableLabel: 'Sombra (0)',
      ldrValue: 0,
      detail: 'Baja luminosidad temporal (< 60 s)',
    };
  }

  if (esOscuro) {
    return {
      code: 'noche',
      label: 'Noche 60 s+',
      tableLabel: 'Noche (0)',
      ldrValue: 0,
      detail: 'Oscuridad sostenida confirmada (> 60 s)',
    };
  }

  return {
    code: 'sin_datos',
    label: 'Sin lectura',
    tableLabel: '—',
    ldrValue: null,
    detail: 'Esperando datos del sensor LDR',
  };
}

export function getStateMeta(rawEstado, pctAbierto = null) {
  const normalized = String(rawEstado ?? '')
    .trim()
    .toLowerCase();

  if (
    normalized.includes('fallo') ||
    normalized.includes('error') ||
    normalized.includes('timeout') ||
    normalized.includes('alarma')
  ) {
    return {
      tone: 'fault',
      shortLabel: 'Fallo',
      heroTitle: 'Fallo detectado en el techo',
      heroSubtitle:
        'El motor superó el tiempo límite o encontró una obstrucción. Revisa el riel y pulsa "Detener / Restablecer fallo".',
    };
  }

  if (normalized.includes('extendiendo') || normalized.includes('abriendo')) {
    return {
      tone: 'open',
      shortLabel: 'Abriendo',
      heroTitle: 'Abriendo techo al sol...',
      heroSubtitle: 'Desplazando la cubierta para exponer la ropa al aire libre.',
    };
  }

  if (
    normalized.includes('recogiendo') ||
    normalized.includes('cerrando') ||
    normalized.includes('retrayendo')
  ) {
    return {
      tone: 'closed',
      shortLabel: 'Cerrando',
      heroTitle: 'Cerrando techo (protegiendo)...',
      heroSubtitle: 'Resguardando las prendas bajo la cubierta protectora.',
    };
  }

  if (
    normalized.includes('extend') ||
    normalized.includes('abiert') ||
    normalized.includes('sol')
  ) {
    return {
      tone: 'open',
      shortLabel: 'Abierto',
      heroTitle: 'Techo abierto (al sol)',
      heroSubtitle: 'La ropa está expuesta al sol y ventilándose con normalidad.',
    };
  }

  if (
    normalized.includes('retra') ||
    normalized.includes('cerrad') ||
    normalized.includes('recogid') ||
    normalized.includes('proteg')
  ) {
    return {
      tone: 'closed',
      shortLabel: 'Cerrado',
      heroTitle: 'Techo cerrado (protegiendo)',
      heroSubtitle: 'Prendas resguardadas de la lluvia o la oscuridad.',
    };
  }

  if (normalized.includes('detenid')) {
    return {
      tone: pctAbierto !== null && pctAbierto >= 60 ? 'open' : 'closed',
      shortLabel: 'Detenido',
      heroTitle: 'Techo detenido manualmente',
      heroSubtitle: 'El motor está en reposo en su posición actual.',
    };
  }

  if (pctAbierto !== null) {
    if (pctAbierto >= 65) {
      return {
        tone: 'open',
        shortLabel: 'Abierto',
        heroTitle: 'Techo abierto (al sol)',
        heroSubtitle: 'Posición estimada por el sensor ultrasónico HC-SR04.',
      };
    }
    return {
      tone: 'closed',
      shortLabel: 'Cerrado',
      heroTitle: 'Techo cerrado (protegiendo)',
      heroSubtitle: 'Posición estimada por el sensor ultrasónico HC-SR04.',
    };
  }

  return {
    tone: 'closed',
    shortLabel: rawEstado ? String(rawEstado) : 'Sin estado',
    heroTitle: 'Esperando estado del ESP32',
    heroSubtitle: 'Aún no se recibió una lectura reciente del dispositivo.',
  };
}

export function formatRawStateLabel(rawEstado) {
  if (!rawEstado) return 'Sin estado';
  const map = {
    extendido: 'Abierto (al sol)',
    abierto: 'Abierto (al sol)',
    retraido: 'Cerrado (protegiendo)',
    retraído: 'Cerrado (protegiendo)',
    cerrado: 'Cerrado (protegiendo)',
    recogido: 'Cerrado (protegiendo)',
    extendiendo: 'Abriendo techo',
    recogiendo: 'Cerrando techo',
    detenido: 'Detenido',
    fallo: 'Fallo',
    fallo_extension: 'Fallo al abrir',
    fallo_recogida: 'Fallo al cerrar',
  };
  const key = String(rawEstado).trim().toLowerCase();
  return map[key] ?? String(rawEstado).replaceAll('_', ' ');
}

let cachedDeviceCols = DEVICE_COLS.split(',').map((c) => c.trim());

/**
 * Obtiene el registro de "dispositivos" usando únicamente DEVICE_COLS (nunca clave_dispositivo).
 * Si alguna columna opcional no existiera en el esquema remoto, la descarta sin usar SELECT *.
 */
export async function fetchDeviceSafe() {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const selectStr = cachedDeviceCols.join(', ');
    const { data, error } = await supabase
      .from('dispositivos')
      .select(selectStr)
      .eq('id', DISPOSITIVO_ID)
      .maybeSingle();

    if (!error) return { data, error: null };

    if (error.code === '42703') {
      const match = String(error.message || '').match(/dispositivos\.([a-zA-Z0-9_]+)/);
      if (match && cachedDeviceCols.includes(match[1])) {
        cachedDeviceCols = cachedDeviceCols.filter((col) => col !== match[1]);
        continue;
      }
    }
    return { data: null, error };
  }
  return { data: null, error: new Error('No se pudo leer la tabla dispositivos') };
}

/**
 * Obtiene filas ordenadas cronológicamente (más recientes primero) por dispositivo_id
 * usando la columna de fecha exacta de cada tabla (fecha_registro, creada_en, fecha_cambio).
 */
export async function fetchOrderedByDevice(table, limit) {
  const selectCols = TABLE_SELECT_COLS[table] ?? '*';
  const orderCol = TABLE_ORDER_COL[table] ?? 'id';
  const { data, error } = await supabase
    .from(table)
    .select(selectCols)
    .eq('dispositivo_id', DISPOSITIVO_ID)
    .order(orderCol, { ascending: false })
    .limit(limit);

  if (error) {
    return { data: [], error };
  }
  return { data: data ?? [], error: null };
}
