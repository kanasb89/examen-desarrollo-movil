const fs = require('fs');
const path = require('path');
const pool = require('../config/db');
const { UPLOAD_DIR } = require('../config/multer');

const CATEGORIAS = ['Alimentación', 'Transporte', 'Servicios', 'Entretenimiento', 'Otros'];
const MONTO_FOTO_OBLIGATORIA = 100;

function baseUrl(req) {
  return (process.env.BASE_URL || `${req.protocol}://${req.get('host')}`).replace(/\/+$/, '');
}

function hoyLocalISO() {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

function borrarArchivo(nombreArchivo) {
  if (!nombreArchivo) return;
  const ruta = path.join(UPLOAD_DIR, path.basename(nombreArchivo));
  fs.unlink(ruta, () => {});
}

function formatear(row) {
  return {
    ...row,
    monto: Number(row.monto),
    fecha: row.fecha instanceof Date
      ? `${row.fecha.getFullYear()}-${String(row.fecha.getMonth() + 1).padStart(2, '0')}-${String(row.fecha.getDate()).padStart(2, '0')}`
      : row.fecha,
  };
}

async function crearGasto(req, res) {
  const archivo = req.file;
  try {
    const { descripcion, monto, categoria, fecha, nota } = req.body || {};
    const errores = {};

    const desc = String(descripcion || '').trim();
    if (desc.length < 3 || desc.length > 50)
      errores.descripcion = 'La descripción debe tener entre 3 y 50 caracteres';

    const montoStr = String(monto ?? '').trim();
    const montoNum = Number(montoStr);
    if (!montoStr || !isFinite(montoNum) || montoNum <= 0)
      errores.monto = 'El monto debe ser mayor que 0';
    else if (!/^\d+(\.\d{1,2})?$/.test(montoStr))
      errores.monto = 'El monto admite máximo 2 decimales';
    else if (montoNum >= 100000000) errores.monto = 'Monto demasiado grande';

    if (!CATEGORIAS.includes(categoria)) errores.categoria = 'Categoría inválida';

    const fechaStr = String(fecha || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaStr) || isNaN(Date.parse(fechaStr)))
      errores.fecha = 'Fecha inválida';
    else if (fechaStr > hoyLocalISO()) errores.fecha = 'La fecha no puede ser futura';

    const notaStr = String(nota || '').trim();
    if (notaStr.length > 150) errores.nota = 'La nota admite máximo 150 caracteres';
    if (categoria === 'Otros' && !notaStr) errores.nota = 'La nota es obligatoria para la categoría Otros';

    if (montoNum >= MONTO_FOTO_OBLIGATORIA && !archivo)
      errores.recibo = 'La fotografía del recibo es obligatoria para montos de Q100.00 o más';

    if (Object.keys(errores).length) {
      if (archivo) borrarArchivo(archivo.filename);
      return res.status(422).json({ message: 'Datos inválidos', errores });
    }

    const reciboUrl = archivo ? `${baseUrl(req)}/uploads/${archivo.filename}` : null;

    const { rows } = await pool.query(
      `INSERT INTO gastos (usuario_id, descripcion, monto, categoria, fecha, nota, recibo_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, usuario_id, descripcion, monto, to_char(fecha, 'YYYY-MM-DD') AS fecha, categoria, nota, recibo_url, created_at`,
      [req.user.id, desc, montoNum.toFixed(2), categoria, fechaStr, notaStr || null, reciboUrl]
    );

    return res.status(201).json(formatear(rows[0]));
  } catch (err) {
    if (archivo) borrarArchivo(archivo.filename);
    console.error(err);
    return res.status(500).json({ message: 'Error interno del servidor' });
  }
}

async function listarGastos(req, res) {
  try {
    const { rows } = await pool.query(
      `SELECT id, usuario_id, descripcion, monto, categoria, to_char(fecha, 'YYYY-MM-DD') AS fecha,
              nota, recibo_url, created_at
       FROM gastos WHERE usuario_id = $1
       ORDER BY fecha DESC, id DESC`,
      [req.user.id]
    );
    return res.status(200).json(rows.map(formatear));
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Error interno del servidor' });
  }
}

async function eliminarGasto(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(404).json({ message: 'Gasto no encontrado' });
    }

    const { rows } = await pool.query('SELECT id, usuario_id, recibo_url FROM gastos WHERE id = $1', [id]);
    const gasto = rows[0];
    if (!gasto) return res.status(404).json({ message: 'Gasto no encontrado' });
    if (gasto.usuario_id !== req.user.id) {
      return res.status(403).json({ message: 'No tienes permiso para eliminar este gasto' });
    }

    await pool.query('DELETE FROM gastos WHERE id = $1', [id]);
    if (gasto.recibo_url) borrarArchivo(gasto.recibo_url.split('/').pop());

    return res.status(200).json({ message: 'Gasto eliminado correctamente' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Error interno del servidor' });
  }
}

module.exports = { crearGasto, listarGastos, eliminarGasto };
