const express = require('express');
const router = express.Router();
const inventarioController = require('../controllers/inventario.controller');
const { verifyToken, checkRole } = require('../middleware/auth.middleware');

// Todas las rutas de inventario están protegidas y requieren un token válido.

// [GET] /api/inventario/stock - Obtiene el stock actual de consumibles
router.get('/stock', verifyToken, inventarioController.getCurrentStock);

// [POST] /api/inventario/entrada - Registra la entrada de nuevo stock
// Solo administradores pueden registrar la entrada de inventario
router.post('/entrada', verifyToken, checkRole('Admin'), inventarioController.addStock);

// [POST] /api/inventario/salida - Registra la salida de stock (entrega a empleado)
// Permite a Técnicos y Administradores registrar salidas
router.post('/salida', verifyToken, inventarioController.removeStock);

// ⚠️ Se podrían agregar rutas para crear o modificar Articulos si es necesario.

module.exports = router;