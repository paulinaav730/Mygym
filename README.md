# MY GYM

Plataforma personal de entrenamiento (PWA) hecha con Next.js (App Router), TypeScript, Tailwind CSS y Lucide React.
Los datos se guardan en el dispositivo (LocalStorage). No hay base de datos ni cuentas.

## Uso local

```bash
npm install
npm run dev      # desarrollo en http://localhost:3000
npm run build    # compilación de producción
npm start        # servir la compilación
```

Los iconos de la PWA se generan con `node scripts/generate-icons.mjs`.

## Estructura

- `src/app/` — pantallas: Inicio, Rutinas (+ editor), Entrenar, Progreso, Historial, Ajustes, Biblioteca.
- `src/lib/store.ts` — estado persistido en LocalStorage (sin problemas de hidratación).
- `src/lib/workout.ts` — motor del entrenamiento: series, descansos (por marca temporal), pausa, historial.
- `src/lib/stats.ts` — racha basada en días programados, cumplimiento semanal, progreso por ejercicio.
- `src/lib/backup.ts` — exportación/importación JSON con validación.
- `public/sw.js` — service worker (instalación y uso sin conexión).

## Subir a GitHub (repositorio privado)

1. Crea un repositorio **privado** vacío en https://github.com/new (sin README ni .gitignore), por ejemplo `my-gym`.
2. En esta carpeta:

```bash
git remote add origin https://github.com/TU_USUARIO/my-gym.git
git branch -M main
git push -u origin main
```

(O con GitHub CLI: `gh repo create my-gym --private --source . --push`.)

## Desplegar en Vercel

1. Entra en https://vercel.com/new e importa el repositorio `my-gym` desde GitHub.
2. Vercel detecta Next.js automáticamente: deja los valores por defecto (Build: `next build`). No hacen falta variables de entorno.
3. Pulsa **Deploy**. Cada `git push` a `main` desplegará una nueva versión.

## Instalar en el celular

- **Android (Chrome):** abre la URL de Vercel → menú ⋮ → *Instalar aplicación*.
- **iPhone (Safari):** abre la URL → Compartir → *Agregar a pantalla de inicio*.

Los datos viven en el navegador del celular: usa **Ajustes → Exportar** para hacer respaldos.

## Limitaciones conocidas

- Recordatorios: usan notificaciones del navegador mientras la app está abierta o en segundo plano activa. **No** llegan con la app cerrada (no hay push con servidor en esta versión).
- El aviso sonoro depende de que el navegador permita audio; en iPhone el modo silencio puede bloquearlo. La vibración solo funciona en Android.
- Demostraciones visuales: los 34 ejercicios incluyen una animación esquemática propia (figura simple, funciona sin conexión). Si agregas en la ficha una URL de GIF, video (.mp4/.webm) o YouTube, se muestra ese video en lugar de la animación.
