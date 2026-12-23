---
name: verify-landing
description: Construye y recorre todas las páginas públicas y el formulario de VecinoClub, con API aislada de producción y evidencia persistente.
user-invocable: true
---

# Verificar la landing

Desde la raíz: `npm ci` y `npx playwright install chromium`.

- Local: `LOYALTY_PLATFORM_DIR=/ruta/loyalty-platform .agents/skills/verify-landing/verify --api local`.
- Staging: `.agents/skills/verify-landing/verify --api staging`.
- Sin navegador: agrega `--no-browser`. No equivale a una verificación completa.

Local requiere Docker y uv (Python 3.13). Instala las dependencias del backend en una venv propia dentro de la evidencia, sin modificar el checkout externo. Levanta DynamoDB en memoria en 18341 y el backend real en 18342, con tabla propia, credenciales ficticias, metadata AWS desactivada y correo sin configurar. Usa el directorio de evidencia como cwd para no cargar `.env`. No necesita Cognito para `/v1/leads`. No usa AWS ni borra recursos ajenos. Desmonta sus procesos y contenedor al terminar.

El servidor estático ocupa 18340; aborta si un puerto está ocupado. Para revisión de moon: `portless vecinoclub-landing sh -c 'python3 -m http.server "$PORT" --directory dist'`. El servidor simple necesita URLs `.html`; el servidor de la corrida admite cleanUrls.

## Comparar e intentar romper

1. Corre todo. Descubre páginas desde dist; revisa resultados en escritorio 1440×900 y móvil 390×844. Compara capturas con la página esperada, sin imágenes vacías, desbordes ni errores. Revisa enlaces, fragmentos, assets y metadatos de cada página.
2. Envía el formulario vacío; cambia correo y celular por valores inválidos (prefijo distinto de 9, ocho y diez dígitos). No deben salir peticiones. Prueba éxito, 422 y 429: mensaje visible y botón nuevamente habilitado.
3. Curl verifica CORS para ambos dominios públicos y rechazo de un origen ajeno, 422 y un único 201. La respuesta real 201 se reproduce en ambos navegadores: evita duplicar el lead y los correos. Los 422 del navegador usan `route.fetch` al destino elegido. El 429 se simula; nunca se fuerza el límite de staging.
4. Producción está prohibida: guarda con prueba ejecutable antes de red, destinos permitidos cerrados y `context.route` que aborta cualquier petición imprevista a staff de producción. No habilites redirecciones en curl ni route.fetch.
5. Compara `declared-headers.json` con vercel.json. El servidor local no reproduce la CDN: no demuestra headers desplegados. Si no hay declaración de CSP u otros headers, repórtalo como hallazgo. Comprueba robots.txt, sitemap.xml y llms.txt; no inventes archivos o políticas para hacer pasar la corrida.

Staging confirmado en `loyalty-platform/infra/samconfig.toml` y `docs/DOMAINS.md`: `https://staff-staging.vecinoclub.cl/api/v1/leads`. Cada corrida hace como máximo un envío válido, identificado como verify-landing con correo @example.com. Ese envío manda correo real a moon. No repitas corridas de staging innecesariamente (100 leads/IP/hora).

## Evidencia y entrega

`test-results/verify/<fecha-hora>/` conserva summary.json, results.json, salida curl (status, headers, body), capturas por página/proyecto y adjuntos de respuesta consumida por la UI. Traza al fallar. La carpeta se imprime incluso ante fallo. Hallazgos de archivos ausentes quedan en summary.json; fallos de contrato/red dan salida distinta de cero.

Informa comando, carpeta, hallazgos y cantidad de envíos. Lo que no pudiste probar de punta a punta, dilo con esas palabras. Un `--no-browser` pendiente requiere que vc corra el mismo comando sin esa opción y revise las capturas.
