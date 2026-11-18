# FitGraph frontend — etapas 2C, 2C.1 y 2C.2

Interfaz académica local con React, TypeScript y Vite. Tiene pantallas de inicio, usuarios, rutinas, ejercicios, registro e historial, y consume únicamente la API Express mediante proxy. La selección de usuario es de demostración y no implementa autenticación. No usar datos reales ni publicar esta configuración.

El recorrido real local de la etapa 2C.1 fue aprobado con los tres motores; las pruebas de estados adversos usan respuestas simuladas. Consultar los [resultados y evidencias](../FitGraph-context/docs/15_RESULTADOS_FRONTEND_2C1.md).

La etapa 2C.2 refinó la navegación móvil, controles, validación, foco y mensajes, conservando el flujo de registro. La regresión real y las evidencias nuevas están documentadas en [resultados 2C.2](../FitGraph-context/docs/16_RESULTADOS_UI_UX_2C2.md).

## Ejecución desde Windows

1. Iniciar Docker Desktop y comprobar los tres contenedores `fitgraph3-local` sin reinicializar bases. Consultar [database](../FitGraph-database/README.md).
2. En una terminal, desde `FitGraph-backend`: `npm.cmd ci` y `npm.cmd start`. La API escucha en `http://127.0.0.1:3000`; comprobar `/health`.
3. En otra terminal, desde `FitGraph-frontend`: `npm.cmd ci` y `npm.cmd run dev`. Abrir `http://127.0.0.1:5173/`. El proxy `/api` de Vite dirige exclusivamente a `127.0.0.1:3000`. El frontend no necesita `.env` ni credenciales de bases.

En esta máquina PowerShell bloquea `npm.ps1`; usar `npm.cmd`. El binario nativo de Rollup fue bloqueado por Control de aplicaciones, por lo que el proyecto usa el reemplazo oficial `@rollup/wasm-node` mediante alias npm. No se modifica ninguna política de seguridad del sistema.

## Pruebas

- `npm.cmd run build`: TypeScript y compilación de producción.
- `npm.cmd test`: pruebas de componentes y cliente API con respuestas simuladas.
- `npm.cmd run test:e2e`: Playwright con URL local explícita; requiere API, Vite y los tres motores disponibles. Ejecuta un recorrido real que crea una sesión ficticia persistente y no la elimina; las demás pruebas de errores y estados usan respuestas simuladas. **No ejecutar contra un entorno con datos reales.**

Playwright utiliza Chrome de `C:/Program Files/Google/Chrome/Application/chrome.exe` si existe; alternativamente establecer `PLAYWRIGHT_CHROMIUM_EXECUTABLE` con la ruta del ejecutable o instalar el Chromium de Playwright con `npx.cmd playwright install chromium`. Las capturas del recorrido real se crean en una carpeta única bajo `FitGraph-context/fuentes-locales/evidencias-2c2/`, excluida de Git; las capturas 2C.1 se conservan separadas. Los reportes de pruebas y `dist/` también están excluidos.

El formulario conserva en `sessionStorage` la misma clave y el mismo contenido ante respuestas inciertas. Para operaciones ya registradas solo consulta el estado; no expone controles administrativos de conciliación. El historial muestra la versión de la bitácora, pero no permite editarla en esta etapa. Las listas reflejan como máximo los 100 registros que retorna la API. Una futura edición deberá implementar y probar el control de versiones del contrato PUT.

El estado de las pruebas reales, evidencias y limitaciones está en [resultados 2C.1](../FitGraph-context/docs/15_RESULTADOS_FRONTEND_2C1.md). No se deben presentar pruebas con respuestas simuladas como prueba de integración real.
