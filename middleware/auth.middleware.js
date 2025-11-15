// --- MIDDLEWARE DE AUTENTICACIÓN ---
const jwt = require('jsonwebtoken');

// Clave secreta (DEBE coincidir con la de auth.controller.js)
const JWT_SECRET = 'Clave_Super_Secreta_Therapedic_2025_IT'; 

/**
 * Middleware para verificar la validez del token JWT.
 */
const verifyToken = (req, res, next) => {
    
    // 1. Obtener el token del encabezado (Header)
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        // Log 1: Si falta el encabezado o el formato es incorrecto
        console.log("Error: No se encontró el encabezado 'Authorization' o no inicia con 'Bearer '.");
        return res.status(401).json({ message: 'Acceso denegado. Formato de token incorrecto.' });
    }

    // Dividir 'Bearer' y el token real
    const token = authHeader.split(' ')[1]; 
    
    // Log 2: Mostrar el token que se intentará verificar
    console.log("Token recibido para verificación:", token); 
    
    // 2. Verificar el token
    jwt.verify(token, JWT_SECRET, (err, decoded) => {
        if (err) {
            // Log 3 (¡CLAVE!): Muestra el error exacto (ej: 'jwt expired', 'invalid signature')
            console.error("Token verification failed:", err.message);
            return res.status(403).json({ message: 'Token inválido o expirado.' });
        }

        // 3. Token válido: adjuntar los datos del usuario a la solicitud (req)
        req.user = decoded; 
        next(); // Continuar
    });
};

/**
 * Función que devuelve un middleware para verificar un rol específico.
 */
const checkRole = (requiredRole) => {
    return (req, res, next) => {
        if (!req.user) {
             return res.status(500).json({ message: 'Error interno: Información de usuario no disponible.' });
        }

        // Permitimos el acceso si el rol del token coincide
        if (req.user.rol === requiredRole) {
            next(); 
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