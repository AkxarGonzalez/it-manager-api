const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const authMiddleware = require('../middleware/auth.middleware');

// [POST] /api/auth/login
// Iniciar sesión y obtener el JWT
router.post('/login', authController.login);

// [GET] /api/auth/user
// Obtiene los datos del usuario autenticado (requiere JWT)
router.get('/user', authMiddleware.verifyToken, authController.getAuthenticatedUser);

// [POST] /api/auth/register
// Endpoint para crear nuevos usuarios IT (solo debería ser accesible por Administradores)
// NOTA: Asumiendo que has implementado la función registerUser en auth.controller.js
router.post('/register', authMiddleware.verifyToken, authMiddleware.checkRole('Admin'), authController.registerUser);

module.exports = router;