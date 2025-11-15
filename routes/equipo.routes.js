const express = require('express');
const router = express.Router();
const equipoController = require('../controllers/equipo.controller');
const { verifyToken, checkRole } = require('../middleware/auth.middleware');

// Rutas de Gestión de Equipos
// GET /api/equipos/
router.get('/', verifyToken, equipoController.getAllEquipos);

// POST /api/equipos/
router.post('/', verifyToken, checkRole('Admin'), equipoController.addEquipo); // Solo Admin para crear equipos

// GET /api/equipos/:id/historial - Obtiene el historial de responsivas de un equipo
router.get('/:id/historial', verifyToken, equipoController.getResponsivaHistory);

// NUEVA RUTA PARA EL FRONTEND (Lista de Tipos de Equipo)
// GET /api/equipos/tipos 
router.get('/tipos', verifyToken, equipoController.getTiposEquipo);


// Rutas de Asignación (Responsivas)
// POST /api/equipos/asignar - Crea una nueva responsiva y marca el equipo como 'Asignado'
router.post('/asignar', verifyToken, checkRole('Admin'), equipoController.assignEquipo);

// PUT /api/equipos/liberar/:id - Libera un equipo (cambia estado a 'Disponible') y finaliza la responsiva 'Activa'.
router.put('/liberar/:id', verifyToken, checkRole('Admin'), equipoController.liberarEquipo);


module.exports = router;