# Servidor de YJV Gestión (prueba)

1. script.google.com › Nuevo proyecto «YJV Gestión (prueba)». Pega `Code.gs` y, en Configuración › mostrar appsscript.json, pega `appsscript.json`.
2. Ejecuta `setup` y acepta los permisos de Drive, correo y Calendar. Copia la **clave** de la propiedad `TOKEN` en Configuración del proyecto › Propiedades del script.
3. Implementar › Nueva implementación › Aplicación web (ejecutar como tú, acceso: cualquiera). Copia la URL `/exec`.
4. En la app: Ajustes › Servidor privado › pega URL y clave. Después guarda tu número habitual.
5. En Configuración del proyecto › Propiedades del script añade `TWILIO_SID`, `TWILIO_TOKEN` y `TWILIO_FROM`. Usa el número saliente de voz que Twilio asigna al destinatario verificado. Si hay varias implementaciones, guarda la URL `/exec` de esta aplicación como `TWILIO_WEBHOOK_URL`.

Pruebas: `node tests/core.test.js` y `node tests/backend.test.js`.
