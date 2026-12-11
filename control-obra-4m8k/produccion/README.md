# ObraControl · versión privada

Frontend móvil Vite y backend Supabase. La demo de GitHub Pages es independiente y no debe recibir datos reales.

## Prueba local con datos ficticios

Requiere Node 22+, Docker y Supabase CLI. Desde esta carpeta:

```sh
npm ci
npx --yes supabase@2.76.8 start
npm test
eval "$(npx --yes supabase@2.76.8 status -o env 2>/dev/null | grep -E '^(API_URL|PUBLISHABLE_KEY|SERVICE_ROLE_KEY)=' | sed 's/^/export /')"
npm run test:integration
```

La integración crea cuentas ficticias y conserva sus registros en el Supabase local desechable. Comprueba inicio de sesión, permisos por obra, compras parciales, facturas vinculadas, concurrencia de recepciones y acceso privado a los archivos. No apunta a instancias remotas. Si se editó una migración, `supabase db reset` la reaplica desde cero **borrando los datos locales**.

Para abrir la interfaz local, define las variables a partir de los valores públicos locales:

```sh
VITE_SUPABASE_URL="$API_URL" VITE_SUPABASE_PUBLISHABLE_KEY="$PUBLISHABLE_KEY" npm run dev
```

## Piloto en la nube

1. Crea un [proyecto Supabase](https://supabase.com/dashboard/new) dedicado, preferiblemente **Central EU (Frankfurt)**. Aplica el esquema desde esta carpeta con `supabase link --project-ref <ref>` y `supabase db push`, siguiendo la [guía de migraciones](https://supabase.com/docs/guides/deployment/database-migrations).
2. En [Auth](https://supabase.com/docs/guides/auth/general-configuration), desactiva **Allow new users to sign up** y **Allow anonymous sign-ins**. Mantén habilitado el proveedor Email. Para el piloto, crea las cuentas de forma administrada en **Authentication → Users** y comparte la contraseña inicial por un canal seguro. La app permite cambiarla.
3. Registra el perfil de cada cuenta en SQL Editor a partir de su UUID en Auth:

   ```sql
   insert into public.oc_profiles (id, name, role)
   values ('UUID_DE_LA_CUENTA', 'Nombre de la persona', 'jefe');
   ```

   Roles: `jefe`, `trabajador`, `compras` y `mixto` (Compras y Obra). El jefe crea la obra y asigna acceso a las cuentas existentes desde **Permisos de esta obra**.
4. Compila con `npm run build` y publica solo la salida `dist` en un hosting HTTPS separado. Define `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` (`sb_publishable_…`) antes de compilar. No pongas claves de servidor, contraseñas ni adjuntos en el frontend o en git. Configura la URL del sitio en Auth.
5. Prueba con dos móviles y datos ficticios: pedido de trabajador → Compra en curso → factura parcial → recepción con foto → comprobación del jefe. Verifica que un trabajador no puede descargar facturas ni ver una obra sin asignar.

### Antes de cargar documentación real

- Define una política de conservación y una copia independiente del bucket privado y prueba su restauración. La [copia de Postgres](https://supabase.com/docs/guides/platform/backups) no incluye los archivos de Storage.
- Revisa la reconciliación con facturas reales anonimizadas: se detectan duplicados dentro de cada obra. Las líneas de la factura y del albarán vinculados deben coincidir; no se admiten facturas agrupadas, abonos ni ajustes complejos de IVA. Los avisos aparecen en la app, no se envían por WhatsApp.
- El OCR lee imágenes en el dispositivo y carga el idioma desde jsDelivr; no sube la imagen a ese proveedor. Revisa sus sugerencias antes de guardar. Los PDF pueden adjuntarse; su transcripción es manual.
- Configura un procedimiento de recuperación de cuentas. Esta interfaz no habilita registro público ni recuperación por correo.
