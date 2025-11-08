// --- MIDDLEWARE DE AUTENTICACIÓN ---
const jwt = require('jsonwebtoken');

// Clave secreta para verificar los tokens (DEBE coincidir con la de auth.controller.js)
// IMPORTANTE: Cambia esta clave a un valor largo y complejo en un archivo .env
const JWT_SECRET = 'tu_clave_secreta_segura'; 

/**
 * Middleware para verificar la validez del token JWT.
 * Se usa para proteger las rutas que requieren que el usuario esté logueado.
 */
const verifyToken = (req, res, next) => {
    // 1. Obtener el token del encabezado (Header)
    // El frontend envía: Authorization: Bearer <token>
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ message: 'Acceso denegado. Formato de token incorrecto.' });
    }

    // Dividir 'Bearer' y el token real
    const token = authHeader.split(' ')[1]; 
    
    // 2. Verificar el token
    jwt.verify(token, JWT_SECRET, (err, decoded) => {
        if (err) {
            // El token es inválido, ha expirado o está manipulado.
            console.error("Token verification failed:", err.message);
            return res.status(403).json({ message: 'Token inválido o expirado.' });
        }

        // 3. Token válido: adjuntar los datos del usuario a la solicitud (req)
        // 'decoded' contiene { usuarioIDTID, rol, iat, exp }
        req.user = decoded; 
        next(); // Continuar con la siguiente función (el controlador de ruta)
    });
};

/**
 * Función que devuelve un middleware para verificar un rol específico.
 * Se usa como checkRole('Admin')
 * @param {string} requiredRole - El rol que se necesita para acceder (ej: 'Admin').
 */
const checkRole = (requiredRole) => {
    return (req, res, next) => {
        // Asumimos que verifyToken ya se ejecutó y req.user existe.
        if (!req.user) {
             // Esto no debería suceder si verifyToken se ejecuta antes, pero es una buena práctica.
             return res.status(500).json({ message: 'Error interno: Información de usuario no disponible.' });
        }

        if (req.user.rol === requiredRole) {
            next(); // El rol coincide, continuar
        } else {
            return res.status(403).json({ message: `Requiere el rol de ${requiredRole} para realizar esta acción.` });
        }
    };
};

// Exportamos verifyToken y la nueva función checkRole
module.exports = {
    verifyToken,
    checkRole
};