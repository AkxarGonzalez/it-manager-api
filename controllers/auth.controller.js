const { poolPromise, sql } = require('../db');
const jwt = require('jsonwebtoken');

// ⚠️ IMPORTANTE: Esta clave debe ser segura y COINCIDIR con la que uses en auth.middleware.js
const JWT_SECRET = 'Clave_Super_Secreta_Therapedic_2025_IT'; 

// --- 1. POST /api/auth/login ---
// Usa SP_ObtenerUsuarioParaLogin y compara la contraseña en texto plano
exports.login = async (req, res) => {
    // Espera { usuario, password } en el cuerpo de la petición
    const { usuario, password } = req.body;
    
    // Validación básica de entrada
    if (!usuario || !password) {
        return res.status(400).send({ message: 'Se requieren usuario y contraseña.' });
    }

    try {
        const pool = await poolPromise;

        // Llama al SP solo con el nombre de usuario
        const result = await pool.request()
            .input('Usuario', sql.VarChar(50), usuario)
            .input('Password', sql.VarChar(255), password)
            .execute('SP_ObtenerUsuarioParaLogin'); 

        const user = result.recordset[0];

        // 1. Verificar si el usuario existe
        if (!user) {
            return res.status(401).send({ message: 'Usuario o contraseña incorrectos.' });
        }
        
        // 2. Verificar la Contraseña (Comparación de texto plano)
        // Se compara la contraseña enviada con el valor de la columna PasswordHash de la DB.
        if (user.PasswordHash !== password) {
             return res.status(401).send({ message: 'Usuario o contraseña incorrectos.' });
        }
        
        // 3. Generar el Token
        // Usamos UsuarioITID como 'id' y Rol como 'rol' en el payload
        const token = jwt.sign(
            { id: user.UsuarioITID, rol: user.Rol },
            JWT_SECRET,
            { expiresIn: '8h' } 
        );

        // Respuesta exitosa
        res.status(200).send({
            message: 'Inicio de sesión exitoso',
            token,
            user: { 
                id: user.UsuarioITID, 
                nombre: user.NombreCompleto, 
                rol: user.Rol 
            }
        });

    } catch (err) {
        console.error("Error en el login:", err);
        res.status(500).send({ message: 'Error interno del servidor.' });
    }
};

// --- 2. GET /api/auth/user (PROTEGIDA) ---
// Devuelve la información del usuario obtenida del JWT
exports.getAuthenticatedUser = async (req, res) => {
    // req.user es poblado por el middleware verifyToken (contiene id y rol)
    try {
        if (!req.user) {
            return res.status(401).send({ message: 'No autenticado.' });
        }

        // Devolvemos la información esencial para el frontend
        res.status(200).send({
            id: req.user.id,
            rol: req.user.rol,
        });
    } catch (err) {
        console.error("Error al obtener usuario autenticado:", err);
        res.status(500).send({ message: 'Error interno del servidor.' });
    }
};


// --- 3. POST /api/auth/register (PROTEGIDA - Solo Admin) ---
// Crea un nuevo usuario IT usando el SP_CrearUsuarioIT
exports.registerUser = async (req, res) => {
    const { usuario, password, nombreCompleto, correoElectronico, rol } = req.body;

    // Validación de campos
    if (!usuario || !password || !nombreCompleto || !correoElectronico || !rol) {
        return res.status(400).send({ message: 'Todos los campos son obligatorios.' });
    }

    try {
        const pool = await poolPromise;

        // Llama a tu SP_CrearUsuarioIT
        const result = await pool.request()
            .input('Usuario', sql.VarChar(50), usuario)
            .input('PasswordHash', sql.VarChar(255), password) 
            .input('NombreCompleto', sql.VarChar(150), nombreCompleto)
            .input('CorreoElectronico', sql.VarChar(100), correoElectronico)
            .input('Rol', sql.VarChar(50), rol)
            .execute('SP_CrearUsuarioIT'); 
            
        // El SP debe devolver el ID del nuevo usuario
        const nuevoUsuarioID = result.recordset[0]?.NuevoUsuarioITID;

        res.status(201).send({ 
            message: 'Usuario IT creado exitosamente.', 
            id: nuevoUsuarioID 
        });

    } catch (err) {
        // Manejo de errores de SQL (ej: violación de restricción UNIQUE, Error 2627)
        if (err.number === 2627) { 
             return res.status(409).send({ message: 'Error: El nombre de usuario o correo ya existen (duplicados).' });
        }
        console.error("Error al registrar usuario:", err);
        res.status(500).send({ message: 'Error interno del servidor al registrar usuario.' });
    }
};