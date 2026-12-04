require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { UPLOAD_DIR } = require('./config/multer');

const authRoutes = require('./routes/authRoutes');
const gastosRoutes = require('./routes/gastosRoutes');

const app = express();

// CORS abierto: emuladores Android (10.0.2.2), dispositivos físicos en red local y localhost.
app.use(
  cors({
    origin: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Recibos accesibles públicamente en /uploads/<archivo>
app.use('/uploads', express.static(UPLOAD_DIR));

app.get('/', (_req, res) => res.json({ app: 'GastosAPP API', status: 'ok' }));
app.use('/auth', authRoutes);
app.use('/gastos', gastosRoutes);

app.use((_req, res) => res.status(404).json({ message: 'Ruta no encontrada' }));

// Manejador de errores (multer, JSON inválido, etc.)
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(422).json({ message: 'La imagen supera el máximo de 5 MB' });
  }
  const status = err.status || (err.name === 'MulterError' ? 422 : 500);
  if (status === 500) console.error(err);
  res.status(status).json({ message: status === 500 ? 'Error interno del servidor' : err.message });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`GastosAPP API escuchando en http://192.168.0.20:${PORT}`);
});
