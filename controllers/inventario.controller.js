const { poolPromise, sql } = require('../db');

// --- 1. GET /api/inventario/stock ---
// Usa SP_ObtenerInventarioConsumibles
exports.getCurrentStock = async (req, res) => {
    try {
        const pool = await poolPromise;
        const result = await pool.request()
            .execute('SP_ObtenerInventarioConsumibles'); // SP: Muestra el stock actual de cada artículo

        res.status(200).json(result.recordset);
    } catch (err) {
        console.error("Error al obtener inventario:", err);
        res.status(500).send({ message: 'Error interno del servidor al obtener inventario.' });
    }
};

// --- 2. POST /api/inventario/entrada ---
// Usa SP_RegistrarEntradaStock
exports.addStock = async (req, res) => {
    // Campos esperados para la entrada de stock
    const { ArticuloID, Cantidad, Proveedor, FechaEntrada } = req.body;
    
    // Validación básica
    if (!ArticuloID || !Cantidad || !Proveedor || !FechaEntrada) {
        return res.status(400).send({ message: 'Todos los campos son obligatorios para la entrada de stock.' });
    }

    try {
        const pool = await poolPromise;
        
        await pool.request()
            .input('ArticuloID', sql.Int, ArticuloID)
            .input('Cantidad', sql.Int, Cantidad)
            .input('UsuarioITID', sql.Int, req.user.id) // ID del usuario IT del token
            .input('Proveedor', sql.VarChar(100), Proveedor)
            .input('FechaEntrada', sql.Date, new Date(FechaEntrada))
            .execute('SP_RegistrarEntradaStock'); 

        res.status(201).send({ message: 'Entrada de stock registrada con éxito.' });
    } catch (err) {
        console.error("Error al registrar entrada:", err);
        res.status(500).send({ message: 'Error interno del servidor al registrar entrada.' });
    }
};

// --- 3. POST /api/inventario/salida ---
// Usa SP_RegistrarSalidaStock
exports.removeStock = async (req, res) => {
    // Campos esperados para la salida de stock
    const { ArticuloID, Cantidad, EmpleadoID } = req.body;
    
    // Validación básica
    if (!ArticuloID || !Cantidad || !EmpleadoID) {
        return res.status(400).send({ message: 'Faltan ArticuloID, Cantidad o EmpleadoID para la salida de stock.' });
    }
    
    try {
        const pool = await poolPromise;
        
        await pool.request()
            .input('ArticuloID', sql.Int, ArticuloID)
            .input('Cantidad', sql.Int, Cantidad)
            .input('UsuarioITID', sql.Int, req.user.id) // Quién registró la salida
            .input('EmpleadoID', sql.Int, EmpleadoID) // A quién se le entregó
            .execute('SP_RegistrarSalidaStock'); 

        res.status(201).send({ message: 'Salida de stock registrada con éxito.' });
    } catch (err) {
        console.error("Error al registrar salida:", err);
        
        // Manejo de errores específicos del SP (ej: Stock Insuficiente - THROW 50001)
        if (err.number === 50001) { 
             return res.status(409).send({ message: 'Error: Stock insuficiente para realizar la salida.' });
        }
        
        res.status(500).send({ message: 'Error interno del servidor al registrar salida.' });
    }
};