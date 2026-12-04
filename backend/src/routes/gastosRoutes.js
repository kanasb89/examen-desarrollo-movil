const router = require('express').Router();
const { verifyToken } = require('../middlewares/auth');
const { upload } = require('../config/multer');
const { crearGasto, listarGastos, eliminarGasto } = require('../controllers/gastosController');

router.use(verifyToken);

router.get('/', listarGastos);
router.post('/', upload.single('recibo'), crearGasto);
router.delete('/:id', eliminarGasto);

module.exports = router;
