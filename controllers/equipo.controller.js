const { poolPromise, sql } = require('../db');

// --- 1. GET /api/equipos/ ---
// Muestra TODOS los equipos (Asignados y Disponibles)
exports.getAllEquipos = async (req, res) => {
    try {
        const pool = await poolPromise;
        
        const result = await pool.request()
            .query(`
                SELECT 
                    E.EquipoID, E.Marca, E.Modelo, E.NumeroSerie, E.IP_DHCP, E.FechaCompra, E.Estado,
                    T.NombreTipo AS TipoEquipo
                FROM 
                    Equipos E
                INNER JOIN 
                    TiposEquipo T ON E.TipoEquipoID = T.TipoEquipoID
            `);

        res.status(200).json(result.recordset);
    } catch (err) {
        console.error("Error al obtener equipos:", err);
        res.status(500).send({ message: 'Error interno del servidor al obtener equipos.' });
    }
};

// --- 2. POST /api/equipos/ ---
// Usa SP_CrearEquipo
exports.addEquipo = async (req, res) => {
    // Nota: Se espera 'TipoNombre' en lugar de 'Tipo'
    const { TipoNombre, Marca, Modelo, NumeroSerie, IP_DHCP, FechaCompra } = req.body;
    
    if (!TipoNombre || !NumeroSerie) {
        return res.status(400).send({ message: 'El Tipo de Equipo y el Número de Serie son obligatorios.' });
    }

    try {
        const pool = await poolPromise;
        const result = await pool.request()
            .input('TipoNombre', sql.VarChar(50), TipoNombre)
            .input('Marca', sql.VarChar(50), Marca || null)
            .input('Modelo', sql.VarChar(50), Modelo || null)
            .input('NumeroSerie', sql.VarChar(100), NumeroSerie)
            .input('IP_DHCP', sql.VarChar(15), IP_DHCP || null)
            .input('FechaCompra', sql.Date, FechaCompra ? new Date(FechaCompra) : null)
            .execute('SP_CrearEquipo');

        const nuevoEquipoID = result.recordset[0]?.NuevoEquipoID;

        res.status(201).send({ 
            message: 'Equipo agregado con éxito.', 
            equipoId: nuevoEquipoID 
        });

    } catch (err) {
        console.error("Error al agregar equipo:", err);
        res.status(500).send({ message: 'Error interno del servidor al agregar equipo.' });
    }
};


// --- 3. POST /api/equipos/asignar ---
// Usa SP_AsignarEquipo
exports.assignEquipo = async (req, res) => {
    const { EquipoID, EmpleadoID, RutaPDF_Responsiva } = req.body; 
    
    if (!EquipoID || !EmpleadoID || !RutaPDF_Responsiva) {
        return res.status(400).send({ message: 'Faltan EquipoID, EmpleadoID o RutaPDF_Responsiva.' });
    }

    try {
        const pool = await poolPromise;
        
        // SP_AsignarEquipo: cambia el estado del equipo y crea la responsiva 'Activa'.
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
        // Manejo de error si el SP lanza el THROW (ej: equipo no disponible, Error 51001)
        if (err.number === 51001) {
            return res.status(409).send({ message: err.message });
        }
        res.status(500).send({ message: 'Error interno del servidor al asignar equipo.' });
    }
};


// --- 4. PUT /api/equipos/liberar/:id ---
// Usa SP_LiberarEquipo
exports.liberarEquipo = async (req, res) => {
    const { id } = req.params; // EquipoID
    
    try {
        const pool = await poolPromise;
        
        // SP_LiberarEquipo: cambia el estado del equipo a 'Disponible' y marca la responsiva activa como 'Historial'.
        await pool.request()
            .input('EquipoID', sql.Int, id)
            .execute('SP_LiberarEquipo'); 

        res.status(200).send({ message: `Equipo ID ${id} liberado y responsiva actualizada.` });
    } catch (err) {
        console.error("Error al liberar equipo:", err);
        res.status(500).send({ message: 'Error interno del servidor al liberar equipo.' });
    }
};


// --- 5. GET /api/equipos/:id/historial ---
// Usa SP_ObtenerHistorialEquipo
exports.getResponsivaHistory = async (req, res) => {
    const { id } = req.params; // ID del equipo
    
    try {
        const pool = await poolPromise;
        const result = await pool.request()
            .input('EquipoID', sql.Int, id)
            .execute('SP_ObtenerHistorialEquipo'); // SP que devuelve la lista de responsivas

        res.status(200).json(result.recordset);
    } catch (err) {
        console.error("Error al obtener historial:", err);
        res.status(500).send({ message: 'Error interno del servidor al obtener historial.' });
    }
};

// --- 6. GET /api/equipos/disponibles ---
// ¡NUEVA FUNCIÓN INTEGRADA! Usa el SP_ObtenerEquiposDisponibles
exports.getEquiposDisponibles = async (req, res) => {
    try {
        const pool = await poolPromise;
        
        const result = await pool.request()
            .execute('SP_ObtenerEquiposDisponibles'); // Llama al SP optimizado
        
        res.status(200).json(result.recordset);

    } catch (err) {
        console.error("Error al obtener equipos disponibles:", err.message);
        res.status(500).json({ message: 'Error interno al consultar disponibilidad.' });
    }
};

// --- 7. GET /api/equipos/tipos ---
// Muestra la lista de Tipos de Equipo
exports.getTiposEquipo = async (req, res) => {
    try {
        const pool = await poolPromise;
        
        // Consulta para obtener solo los nombres de los TiposEquipo
        const result = await pool.request()
            .query(`
                SELECT NombreTipo
                FROM TiposEquipo
                ORDER BY NombreTipo
            `);

        // Mapear el resultado para obtener solo un array de strings (como espera tu frontend)
        const tipos = result.recordset.map(record => record.NombreTipo);

        // Devolver la respuesta en el formato { data: [...] } para que el frontend la pueda manejar
        res.status(200).json({ data: tipos });

    } catch (err) {
        console.error("Error al obtener Tipos de Equipo:", err);
        res.status(500).send({ message: 'Error interno del servidor al obtener tipos de equipo.' });
    }
};