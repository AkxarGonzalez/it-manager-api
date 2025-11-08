const express = require('express');
const router = express.Router();
const mantenimientoController = require('../controllers/mantenimiento.controller');
const { verifyToken, checkRole } = require('../middleware/auth.middleware');

// Todas las rutas de mantenimiento están protegidas y requieren un token válido.

// [POST] /api/mantenimiento/ - Registrar nuevo mantenimiento
// Permite a cualquier usuario IT registrar un mantenimiento.
router.post('/', verifyToken, mantenimientoController.addMaintenanceRecord);

// [PUT] /api/mantenimiento/:id/estado - Actualizar estado de un mantenimiento
router.put('/:id/estado', verifyToken, mantenimientoController.updateMaintenanceStatus);

// [GET] /api/mantenimiento/pendientes - Obtener lista de mantenimientos pendientes
router.get('/pendientes', verifyToken, mantenimientoController.getPendingMaintenance);

// [GET] /api/mantenimiento/equipo/:equipoId/historial - Obtener historial por equipo
router.get('/equipo/:equipoId/historial', verifyToken, mantenimientoController.getMaintenanceHistory);


module.exports = router;