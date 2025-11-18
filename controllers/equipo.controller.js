const { poolPromise, sql } = require('../db');

// --- 1. GET /api/equipos/ ---
exports.getAllEquipos = async (req, res) => {
    try {
        const pool = await poolPromise;
        
        const result = await pool.request()
            .query(`
                SELECT 
                    E.EquipoID, 
                    E.Marca, 
                    E.Modelo, 
                    E.NumeroEquipo, 
                    E.NumeroSerie, 
                    E.IP_DHCP, 
                    E.FechaCompra, 
                    E.Estado,
                    T.NombreTipo AS TipoEquipo
                FROM 
                    Equipos E
                INNER JOIN 
                    TiposEquipo T ON E.TipoEquipoID = T.TipoEquipoID
                ORDER BY E.EquipoID DESC 
            `);

        res.status(200).json({ data: result.recordset }); 
    } catch (err) {
        console.error("Error al obtener equipos:", err);
        res.status(500).send({ message: 'Error interno del servidor al obtener equipos.' });
    }
};

// --- 2. POST /api/equipos/ ---
exports.addEquipo = async (req, res) => {
    const { TipoNombre, Marca, Modelo, NumeroSerie, IP_DHCP, FechaCompra, NumeroEquipo } = req.body;
    
    if (!TipoNombre || !NumeroSerie || !NumeroEquipo) {
        return res.status(400).send({ message: 'El Tipo de Equipo, el Número de Serie y el Código de Inventario son obligatorios.' });
    }

    try {
        const pool = await poolPromise;
        const request = pool.request();
            
        request.input('TipoNombre', sql.VarChar(50), TipoNombre);
        request.input('Marca', sql.VarChar(50), Marca || null);
        request.input('Modelo', sql.VarChar(50), Modelo || null);
        request.input('NumeroSerie', sql.VarChar(100), NumeroSerie);
        request.input('NumeroEquipo', sql.VarChar(50), NumeroEquipo); 
        request.input('IP_DHCP', sql.VarChar(15), IP_DHCP || null);
        // Aseguramos que la fecha sea válida o null
        request.input('FechaCompra', sql.Date, FechaCompra ? new Date(FechaCompra) : null);
        
        const result = await request.execute('SP_CrearEquipo');

        const nuevoEquipoID = result.recordset[0]?.NuevoEquipoID;

        res.status(201).send({ 
            message: 'Equipo agregado con éxito.', 
            equipoId: nuevoEquipoID 
        });

    } catch (err) {
        console.error("Error al agregar equipo:", err);
        
        if (err.number && err.number === 2627) { 
            return res.status(409).send({ message: `El código de inventario o el número de serie ya existen.` });
        }
        res.status(500).send({ message: 'Error interno del servidor al agregar equipo.' });
    }
};

// --- 3. PUT /api/equipos/:id ---
// CORRECCIÓN/ADICIÓN: Actualizar Equipo usando SP_ActualizarEquipo
exports.updateEquipo = async (req, res) => {
    const { id } = req.params;
    const { TipoNombre, Marca, Modelo, NumeroSerie, NumeroEquipo, IP_DHCP, FechaCompra, Estado } = req.body;

    if (!TipoNombre || !NumeroSerie || !NumeroEquipo || !Estado) {
        return res.status(400).send({ message: 'El Tipo, Serie, Código de Inventario y Estado son obligatorios.' });
    }

    try {
        const pool = await poolPromise;
        const request = pool.request();
        
        request.input('EquipoID', sql.Int, id);
        request.input('TipoNombre', sql.VarChar(50), TipoNombre); // Usa el nombre de la BD (Laptop, PC)
        request.input('Marca', sql.VarChar(50), Marca || null);
        request.input('Modelo', sql.VarChar(50), Modelo || null);
        request.input('NumeroSerie', sql.VarChar(100), NumeroSerie);
        request.input('NumeroEquipo', sql.VarChar(50), NumeroEquipo);
        request.input('IP_DHCP', sql.VarChar(15), IP_DHCP || null);
        request.input('FechaCompra', sql.Date, FechaCompra ? new Date(FechaCompra) : null);
        request.input('Estado', sql.VarChar(50), Estado);

        await request.execute('SP_ActualizarEquipo');

        res.status(200).send({ 
            message: `Equipo ID ${id} actualizado con éxito.`
        });

    } catch (err) {
        console.error("Error al actualizar equipo:", err);
        if (err.number && err.number === 2627) { 
            return res.status(409).send({ message: `El código de inventario o el número de serie ya existen en otro equipo.` });
        }
        res.status(500).send({ message: 'Error interno del servidor al actualizar equipo.' });
    }
};

// --- 4. DELETE /api/equipos/:id ---
// ADICIÓN: Eliminar Equipo usando SP_EliminarEquipo
exports.deleteEquipo = async (req, res) => {
    const { id } = req.params;

    try {
        const pool = await poolPromise;
        
        await pool.request()
            .input('EquipoID', sql.Int, id)
            .execute('SP_EliminarEquipo'); 

        res.status(200).send({ message: `Equipo ID ${id} eliminado con éxito.` });

    } catch (err) {
        console.error("Error al eliminar equipo:", err);
        // Si el equipo está asignado, el SP debería manejarlo y lanzar un error específico.
        if (err.number === 51000) { // Asumiendo un número de error personalizado de tu SP
             return res.status(409).send({ message: 'No se puede eliminar un equipo que está asignado o tiene historial.' });
        }
        res.status(500).send({ message: 'Error interno del servidor al eliminar equipo.' });
    }
};

// --- 5. POST /api/equipos/asignar ---
exports.assignEquipo = async (req, res) => {
    const { EquipoID, EmpleadoID, RutaPDF_Responsiva } = req.body; 
    // ... (Tu código de asignación es correcto, no se toca) ...
    if (!EquipoID || !EmpleadoID || !RutaPDF_Responsiva) {
        return res.status(400).send({ message: 'Faltan EquipoID, EmpleadoID o RutaPDF_Responsiva.' });
    }

    try {
        const pool = await poolPromise;
        
        const result = await pool.request()
            .input('EquipoID', sql.Int, EquipoID)
            .input('EmpleadoID', sql.Int, EmpleadoID)
            .input('RutaPDF_Responsiva', sql.VarChar(255), RutaPDF_Responsiva)
            .execute('SP_AsignarEquipo'); 

        const nuevaResponsivaID = result.recordset[0]?.NuevaResponsivaID;

        res.status(201).send({ 
            message: 'Equipo asignado y Responsiva creada exitosamente.',
            responsivaId: nuevaResponsivaID
        });

    } catch (err) {
        console.error("Error al asignar equipo:", err);
        if (err.number === 51001) {
            return res.status(409).send({ message: err.message });
        }
        res.status(500).send({ message: 'Error interno del servidor al asignar equipo.' });
    }
};


// --- 6. PUT /api/equipos/liberar/:id ---
exports.liberarEquipo = async (req, res) => {
    const { id } = req.params; 
    // ... (Tu código de liberación es correcto, no se toca) ...
    try {
        const pool = await poolPromise;
        
        await pool.request()
            .input('EquipoID', sql.Int, id)
            .execute('SP_LiberarEquipo'); 

        res.status(200).send({ message: `Equipo ID ${id} liberado y responsiva actualizada.` });
    } catch (err) {
        console.error("Error al liberar equipo:", err);
        res.status(500).send({ message: 'Error interno del servidor al liberar equipo.' });
    }
};


// --- 7. GET /api/equipos/:id/historial ---
exports.getResponsivaHistory = async (req, res) => {
    const { id } = req.params; 
    // ... (Tu código de historial es correcto, no se toca) ...
    try {
        const pool = await poolPromise;
        const result = await pool.request()
            .input('EquipoID', sql.Int, id)
            .execute('SP_ObtenerHistorialEquipo'); 

        res.status(200).json(result.recordset);
    } catch (err) {
        console.error("Error al obtener historial:", err);
        res.status(500).send({ message: 'Error interno del servidor al obtener historial.' });
    }
};

// --- 8. GET /api/equipos/disponibles ---
exports.getEquiposDisponibles = async (req, res) => {
    // ... (Tu código de disponibles es correcto, no se toca) ...
    try {
        const pool = await poolPromise;
        
        const result = await pool.request()
            .execute('SP_ObtenerEquiposDisponibles'); 
        
        res.status(200).json(result.recordset);

    } catch (err) {
        console.error("Error al obtener equipos disponibles:", err.message);
        res.status(500).json({ message: 'Error interno al consultar disponibilidad.' });
    }
};

// --- 9. GET /api/equipos/tipos ---
// ESTA ES LA FUNCIÓN CLAVE, Y YA ES CORRECTA.
exports.getTiposEquipo = async (req, res) => {
    try {
        const pool = await poolPromise;
        
        const result = await pool.request()
            .query(`
                SELECT TipoEquipoID, NombreTipo
                FROM TiposEquipo
                ORDER BY NombreTipo
            `);

        // NO SE APLICA NINGUNA TRADUCCIÓN.
        res.status(200).json({ 
            success: true,
            data: result.recordset 
        });

    } catch (err) {
        console.error("Error al obtener Tipos de Equipo:", err);
        res.status(500).send({ message: 'Error interno del servidor al obtener tipos de equipo.' });
    }
};