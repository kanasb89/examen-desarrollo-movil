const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function firmarToken(usuario) {
  return jwt.sign({ id: usuario.id, correo: usuario.correo }, process.env.JWT_SECRET, {
    expiresIn: '7d',
  });
}

function datosUsuario(u) {
  return { id: u.id, nombre: u.nombre, correo: u.correo };
}

async function registro(req, res) {
  try {
    const { nombre, correo, password } = req.body || {};
    const errores = {};

    if (!nombre || !String(nombre).trim()) errores.nombre = 'El nombre es obligatorio';
    else if (String(nombre).trim().length > 100) errores.nombre = 'Máximo 100 caracteres';

    if (!correo || !EMAIL_RE.test(String(correo).trim())) errores.correo = 'Correo inválido';
    else if (String(correo).trim().length > 150) errores.correo = 'Máximo 150 caracteres';

    if (!password || String(password).length < 6)
      errores.password = 'La contraseña debe tener al menos 6 caracteres';

    if (Object.keys(errores).length) {
      return res.status(422).json({ message: 'Datos inválidos', errores });
    }

    const correoNorm = String(correo).trim().toLowerCase();
    const existe = await pool.query('SELECT id FROM usuarios WHERE correo = $1', [correoNorm]);
    if (existe.rowCount > 0) {
      return res.status(409).json({ message: 'El correo ya está registrado' });
    }

    const hash = await bcrypt.hash(String(password), 10);
    const { rows } = await pool.query(
      'INSERT INTO usuarios (nombre, correo, password_hash) VALUES ($1, $2, $3) RETURNING id, nombre, correo',
      [String(nombre).trim(), correoNorm, hash]
    );
    const usuario = rows[0];

    return res.status(201).json({ token: firmarToken(usuario), usuario: datosUsuario(usuario) });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Error interno del servidor' });
  }
}

async function login(req, res) {
  try {
    const { correo, password } = req.body || {};
    if (!correo || !password) {
      return res.status(401).json({ message: 'Credenciales incorrectas' });
    }

    const { rows } = await pool.query('SELECT * FROM usuarios WHERE correo = $1', [
      String(correo).trim().toLowerCase(),
    ]);
    const usuario = rows[0];
    if (!usuario) return res.status(401).json({ message: 'Credenciales incorrectas' });

    const ok = await bcrypt.compare(String(password), usuario.password_hash);
    if (!ok) return res.status(401).json({ message: 'Credenciales incorrectas' });

    return res.status(200).json({ token: firmarToken(usuario), usuario: datosUsuario(usuario) });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Error interno del servidor' });
  }
}

module.exports = { registro, login };
