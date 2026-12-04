# Ritmo

Organizador diario para PC, laptop y celular: **tareas**, **hábitos** y **notas** en una interfaz limpia que funciona sin conexión.

## Características

- **Hoy:** tareas agrupadas (atrasadas, hoy, próximas), prioridad, fecha límite, repetición, `#etiquetas` y búsqueda
- **Calendario** mensual con tareas por día
- **Hábitos** con rachas, récord y mapa de actividad de 12 semanas
- **Resumen:** recomendaciones por reglas, gráficos de la semana y temporizador de enfoque
- Subtareas, papelera de 30 días y deshacer al eliminar
- **Paleta de comandos** (`Ctrl/Cmd + K`), atajos `N` y `/`, deshacer al eliminar
- Notas con guardado automático, color de acento y tema claro/oscuro
- PWA instalable y 100 % offline; copias de seguridad en JSON
- Sin dependencias ni build. Tus datos nunca salen de tu dispositivo

## Privacidad y seguridad

- Sin cuentas, sin rastreo, sin servidores: todo se guarda en tu dispositivo. Ver [PRIVACY.md](PRIVACY.md)
- Política de contenido estricta (CSP) y validación de todo dato importado
- Aviso de nueva versión, aviso si el almacenamiento falla y recordatorio de copia de seguridad
- Opción de borrar todos tus datos desde Ajustes. Reportes de seguridad: [SECURITY.md](SECURITY.md)

## Desarrollo

```bash
npm start   # servidor local
npm test    # pruebas (Node 20+, sin dependencias)
```

## Despliegue

Cada push a `main` ejecuta las pruebas y publica en GitHub Pages (`.github/workflows/pages.yml`). Activa antes **Settings → Pages → Source: GitHub Actions**.

## Estructura

```
index.html · css/styles.css
js/app.js     Interfaz y eventos
js/store.js   Persistencia y migración de datos
js/utils.js   Lógica pura (fechas, rachas, recurrencia)
js/insights.js Recomendaciones por reglas
js/calendar.js · js/palette.js
test/         Pruebas automáticas
sw.js         Service worker (offline)
```

## Contribuir

Lee [CONTRIBUTING.md](CONTRIBUTING.md) y el [CHANGELOG](CHANGELOG.md).

## Licencia

MIT
