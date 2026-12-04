# GastoSnap

Control de gastos personales con fotografía de recibos. Ionic + Angular (Standalone) + Capacitor, API Node.js/Express + PostgreSQL.
Bernardo Canas - 202401637
## 1. Base de datos

```bash
createdb -U postgres gastosnap
psql -U postgres -d gastosnap -f backend/schema.sql
```

## 2. Backend
```bash
cd backend
cp .env.example .env      # edita DATABASE_URL, JWT_SECRET y BASE_URL
npm install
npm run dev               # http://0.0.0.0:3000
```

`BASE_URL`: `http://10.0.2.2:3000` (emulador Android) o `http://<IP-de-tu-PC>:3000` 

## 3. Frontend

```bash
cd frontend
npm install
# Edita src/environments/environment.ts -> apiUrl (misma URL que BASE_URL)
npx ionic serve           # prueba en navegador
npm run build             # genera /www
npx cap add android
npx cap sync
npx cap open android      # abre Android Studio y ejecuta
```

Después de cada cambio: `npm run build && npx cap sync`.

## Notas
- El carné (últimos 4 dígitos, `1637`) se configura en `src/environments/environment.ts`.
- `capacitor.config.ts` habilita HTTP (cleartext) para desarrollo local.
- En Android, `@capacitor/camera` declara el permiso de cámara; se solicita en ejecución.
- Íconos: coloca `src/assets/icon/favicon.png` (opcional) o ejecuta `npx @capacitor/assets generate`.
