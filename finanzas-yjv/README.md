# Nexo · Finanzas personales y YJV

Aplicación web instalable en español para euros. Requiere conexión a Internet. El servidor guarda las cuentas de usuario, los dos espacios contables, los adjuntos y las autorizaciones en SQLite. El navegador conserva la preferencia de tema.

## Empezar desde el móvil

1. Abre la dirección HTTPS del servidor en Safari o Chrome. La [demo pública](https://nexo-yjv-229109.netlify.app/?v=2) sirve para practicar con datos ficticios. Se reinicia al recargar. El registro, el lector de tickets y los bancos necesitan la versión con servidor.
2. En la versión con servidor pulsa **Datos de prueba → Crear cuenta nueva**. Elige un usuario de 3 a 80 caracteres sin espacios y una contraseña de aplicación de 10 a 100 caracteres. Conserva la contraseña en tu gestor. Esta versión carece de restablecimiento por correo.
3. En **Cuentas y tarjetas → Añadir**, crea cada banco con el saldo anterior al primer movimiento. En **Efectivo**, indica cuánto tienes al empezar. Elige **Personal** o **YJV** antes de registrar datos. Cada espacio tiene su propio saldo, movimientos, categorías y presupuestos.
4. Para instalar en iPhone, abre Safari, pulsa **Compartir → Añadir a pantalla de inicio**. En Android, entra en Chrome y pulsa **⋮ → Instalar aplicación** o **Añadir a pantalla de inicio**. Usa el dominio HTTPS definitivo para la instalación.
5. En **Ajustes** puedes cambiar el tema, gestionar categorías, descargar ambos espacios con sus adjuntos en JSON o eliminar la cuenta con tu contraseña. La eliminación afecta a los dos espacios. Desconecta antes los bancos para revocar las sesiones con el proveedor. También puedes revocar el consentimiento en tu banco.

## Registrar el dinero

- **Débito**. Vincula la tarjeta al banco. Un pago reduce el saldo del banco una sola vez. Con 2.000 € en el banco y 300 € en billetes, paga 50 € con la tarjeta y registra un gasto en efectivo de 20 €. Verás 1.950 € en el banco, 280 € en efectivo y 2.230 € disponibles.
- **Crédito**. Registra la deuda inicial con signo negativo. Cada compra reduce el disponible y cuenta como gasto. Paga la liquidación con **Transferir o liquidar tarjeta**, origen banco y destino tarjeta de crédito. La deuda se cancela y el gasto se mantiene una sola vez. El límite de crédito queda fuera del disponible.
- **Cajero**. Usa **Efectivo → Retirada de cajero** o **Depositar**. Comprueba origen y destino. **Contar efectivo** registra la diferencia como ajuste separado del resultado mensual.
- **Tickets**. Al añadir un movimiento pulsa **Escanear ticket**. El servidor procesa la foto con Tesseract en español. Revisa el comercio, el importe y la categoría antes de guardar. Puedes adjuntar JPG, PNG o PDF de hasta 5 MB. Oculta antes cualquier número de tarjeta o dato bancario del documento. Usa alias en las cuentas. Introduce las credenciales del banco exclusivamente en la página del banco.
- **YJV**. Crea un cliente y una obra con su precio acordado. Registra anticipos y demás cobros como ingresos vinculados a la obra. Asigna los costes a la misma obra. El beneficio cobrado es lo cobrado menos los gastos registrados. El pendiente es el precio acordado menos los cobros, incluidos los anticipos.
- **Informes**. Selecciona la fecha de referencia y el periodo. La semana va del lunes al domingo. Los informes y sus exportaciones Excel, CSV y PDF corresponden al espacio activo. En **Presupuestos** fija un límite general o por categoría. Los avisos se muestran dentro de la aplicación al superar el importe.

## Desplegar con Docker Compose

Usa un servidor Linux con Docker y Compose, un dominio propio apuntando al servidor y HTTPS. Ejecuta los comandos en la carpeta de Nexo. Se construyen los recursos web con Node 24 y se ejecuta Flask con Gunicorn y un proceso de mantenimiento. El modo manual funciona con la configuración predeterminada.

```sh
docker compose up -d --build
docker compose ps
curl -fsS http://127.0.0.1:8000/api/me
```

La respuesta inicial debe contener `"configured":false` y un nombre vacío. El puerto 8000 solo escucha en la interfaz de bucle local. Instala Caddy en el host y configura este bloque sustituyendo el dominio. Permite los puertos 80 y 443. Mantén el registro de URL con parámetros desactivado en el proxy, especialmente en la ruta de retorno bancaria.

```caddy
finanzas.example.com {
    reverse_proxy 127.0.0.1:8000
}
```

Cuando el servidor solo sea accesible a través de Caddy, añade `TRUST_PROXY=1` a `.env` y ejecuta `docker compose up -d`. Esta opción confía en la última dirección de X-Forwarded-For para limitar los intentos por visitante. Recarga Caddy y abre el dominio. Las cookies son Secure, HttpOnly y SameSite=Lax, con caducidad de siete días. El registro está abierto a quien acceda a la web. Para uso privado limita el acceso en el proxy a usuarios autorizados y permite su retorno desde el banco. Para pruebas en localhost sin HTTPS se puede ejecutar `LOCAL_HTTP=1 docker compose up -d`. En producción usa siempre el valor predeterminado 0.

## Conexión bancaria en España

1. Registra una aplicación de información de cuentas (AIS) en el [panel de Enable Banking](https://enablebanking.com/cp/applications). Empieza en el entorno de prueba. Para cuentas reales necesitas la activación de producción del proveedor y una entidad española compatible. Consulta su [guía](https://enablebanking.com/docs/api/quick-start/) y [referencia](https://enablebanking.com/docs/api/reference/).
2. Registra exactamente la URL de retorno `https://finanzas.example.com/api/callback` con tu dominio. Obtén el identificador de aplicación y el archivo PEM privado correspondiente a la clave pública registrada. Guarda el archivo solo en el servidor como `/etc/nexo/bank/app.pem`. Da acceso de lectura al UID 10001 del contenedor y restringe el resto de permisos.
3. Crea un archivo local `.env` junto a Compose con estos valores de ejemplo. Sustituye el identificador y dominio. Excluye el archivo y las claves del repositorio.

```dotenv
EB_APP_ID=identificador-del-proveedor
EB_REDIRECT=https://finanzas.example.com/api/callback
BANK_KEYS_DIR=/etc/nexo/bank
```

Compose monta el directorio de claves en modo lectura y define `EB_KEY_FILE=/run/bank/app.pem`. Si ejecutas Python directamente, exporta `EB_APP_ID`, `EB_REDIRECT`, `EB_KEY_FILE` con la ruta absoluta al PEM y `DATA_DIR` con una carpeta privada persistente.

4. Ejecuta `docker compose up -d`. En **Cuentas y tarjetas → Conectar banco** elige la entidad, autoriza las cuentas en el banco y vuelve a Nexo. Repite para otras entidades. El espacio YJV solicita acceso de empresa. Revisa el tipo de cuenta y saldo antes de registrar operaciones. Si ya habías creado el mismo banco manualmente, evita sumar ambos históricos. La importación crea su propia cuenta identificada por el proveedor.
5. Cada seis horas se consultan movimientos contabilizados de los últimos 90 días disponibles en euros. **Sincronizar** fuerza una consulta. La conexión solicita 89 días de consentimiento, sujetos a las condiciones del banco. Vuelve a conectar cuando caduque. El banco determina qué tarjetas, comercios, saldos y fechas comunica.

La importación usa referencias por cuenta. Cuando faltan, compara fecha, signo, importe, texto y número de ocurrencia. Revisa movimientos con conceptos cambiantes, transferencias internas y liquidaciones ambiguas. Dos anotaciones de una misma liquidación ya importadas en banco y crédito se pueden marcar como ajustes de salida y entrada. Si solo aparece el cargo del banco y llevas el crédito manualmente, edita el cargo como transferencia a la tarjeta. Comprueba el saldo inicial si el banco solo comunica un saldo disponible o aparece el aviso de revisión.

## Copias y recuperación

El volumen Docker `datos` contiene la base y los adjuntos. El servicio de mantenimiento crea una copia SQLite al día en `/data/backups` y conserva siete días. Las copias pueden contener datos eliminados hasta que caduquen. Protege el volumen con cifrado de disco. Para cubrir una avería del servidor, copia periódicamente el archivo diario a un almacenamiento cifrado independiente. El JSON personal es para consulta y portabilidad. Para restaurar el servidor completo usa la copia SQLite.

```sh
docker compose exec mantenimiento ls -l /data/backups
docker compose cp mantenimiento:/data/backups/AAAA-MM-DD.db ./respaldo.db
```

Para recuperar, sustituye la fecha por la de la copia elegida. Detén los servicios, conserva una copia de la base actual y restaura con la API de SQLite. La restauración afecta a todos los usuarios y devuelve los datos a la fecha de la copia. Invalida las sesiones de acceso restauradas y revisa los consentimientos bancarios.

```sh
docker compose stop
docker compose run --rm -T mantenimiento python - AAAA-MM-DD <<'PY'
import sqlite3, sys, time
from datetime import date
day = date.fromisoformat(sys.argv[1])
src = sqlite3.connect(f"file:/data/backups/{day}.db?mode=ro", uri=True)
assert src.execute("pragma integrity_check").fetchone()[0] == "ok"
db = sqlite3.connect("/data/ledger.db")
db.backup(sqlite3.connect(f"/data/previa-{int(time.time())}.db"))
src.backup(db)
db.execute("delete from sessions")
db.commit()
PY
docker compose up -d
```

Custodia la copia previa y elimínala cuando termines de verificar la recuperación. Evita borrar el volumen al actualizar.

## Comprobaciones de desarrollo

Con Node 24, Python 3.10 o superior, Tesseract y su paquete de idioma español instalados, ejecuta en un entorno virtual de Python los siguientes comandos.

```sh
npm ci
npm run build
npm test
python -m pip install -r requirements.txt
python -m unittest -v
```

Las pruebas utilizan usuarios temporales, una base separada y respuestas bancarias simuladas. Para validar un banco real hace falta completar la configuración y el consentimiento.

## Instalación privada en Netlify

El adaptador ejecuta Flask en una función con CPython para Linux x86-64. Lee la base SQLite de Netlify Blobs con consistencia fuerte y guarda los cambios mediante una escritura condicional. Si otro dispositivo ha guardado antes, recarga la página. Está pensado para un titular con pocos adjuntos. Cada petición carga la base completa y las funciones tienen límites de tiempo y tamaño. La interfaz admite hasta 3 MB por ticket en Netlify para reservar espacio a la codificación y a los movimientos del libro.

1. Crea un sitio dedicado y configura en producción las variables de entorno de Netlify. Genera valores aleatorios independientes para `NEXO_INVITE` (invitación del titular) y `JOB_TOKEN` (mantenimiento). Configura `EB_REDIRECT` con la URL HTTPS del sitio seguida de `/api/callback`. Para activar el banco añade `EB_KEY` con el PEM privado multilínea y `EB_APP_ID` con el identificador de la aplicación registrada con su certificado público. Vuelve a desplegar cada vez que cambien las variables.
2. En Linux x86-64 con Node 24, uv y el modelo español de Tesseract instalados, genera el paquete fuera del repositorio y despliega con el identificador del sitio en NETLIFY_SITE_ID y el token del administrador en NETLIFY_AUTH_TOKEN.

```sh
npm ci
npm run build
stage=$(mktemp -d)
hosting/package.sh "$stage"
(cd "$stage" && node_modules/.bin/netlify deploy --no-build --prod --site "$NETLIFY_SITE_ID")
```

3. Comprueba que `/api/me` devuelve `private: true`. Abre **Datos de prueba → Crear cuenta nueva** e introduce la invitación desde la configuración privada de Netlify. El registro se cierra mientras exista la cuenta. Las páginas públicas están en `/privacidad` y `/condiciones`.
4. La función de mantenimiento se programa cada seis horas. Guarda hasta siete copias diarias en el almacén privado `private-ledger`, claves `backup-0` a `backup-6`. Para restaurar, detén las escrituras, descarga la copia elegida por el día UTC de sus metadatos, conserva una copia de `ledger`, comprueba la integridad con SQLite y borra las sesiones de la copia como en la restauración Docker. Sustituye `ledger` en el mismo almacén con la base verificada antes de reanudar el acceso.
