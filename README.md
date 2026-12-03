# Tendedero Inteligente · Panel Web IoT

Aplicación web minimalista y moderna para monitorear y controlar en tiempo real el proyecto IoT **Tendedero Inteligente (ESP32)** con **React + Vite + Tailwind CSS + Supabase**.

## Características principales

- **Autenticación segura** con Supabase Auth y perfil de usuario (`perfiles`: nombre y rol).
- **Sin `react-router`**: navegación por estado interno, evitando errores `404` al desplegar en Vercel.
- **Tiempo real + respaldo automático**: suscripción a Supabase Realtime en `dispositivos`, `lecturas`, `eventos` y `alertas`, más refresco automático cada 15 s y al volver a la pestaña (`visibilitychange`).
- **Seguridad de columnas**: `DEVICE_COLS` en `src/lib/supabase.js` selecciona explícitamente las columnas de `dispositivos` excluyendo `clave_dispositivo`.
- **5 vistas completas**:
  - **Panel**: hero dinámico (verde abierto, azul cerrado protegiendo, rojo fallo), barra e ilustración de apertura del techo (`%`), 3 tarjetas de sensores reales (Lluvia HW-028, Iluminación LDR, Posición HC-SR04) y control de Modo + Acciones manuales.
  - **Telemetría**: gráfica SVG responsiva (0–15 cm) con límites calibrados de Cerrado y Abierto + tabla responsiva en hora de Bolivia (`America/La_Paz`).
  - **Bitácora**: últimos 20 cambios de estado de la tabla `eventos`.
  - **Alertas**: centro de notificaciones con severidad (`critica`, `advertencia`, `info`), marcado individual y masivo.
  - **Calibración**: edición de umbrales, recorrido ultrasónico y tiempos del motor.

## Desarrollo local

```bash
npm install
npm run dev
```

## Compilar para producción

```bash
npm run build
npm run preview
```

## Despliegue en Vercel

1. Sube este repositorio a GitHub.
2. En Vercel selecciona **Add New Project** e importa el repositorio.
3. Vercel detectará **Vite** automáticamente (`Build Command: npm run build`, `Output Directory: dist`).
4. Haz clic en **Deploy**.
