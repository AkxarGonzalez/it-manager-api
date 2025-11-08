const { poolPromise, sql } = require('../db');
const { sendEmail } = require('../utils/email.utils'); // Importar la utilidad de correo

// --- Funciones auxiliares (simuladas) ---

// Función para obtener el correo del técnico o administrador asignado (simulación)
const getTechnicianEmail = async (UsuarioITID) => {
    try {
        const pool = await poolPromise;
        const result = await pool.request()
            .input('UsuarioITID', sql.Int, UsuarioITID)
            .query('SELECT CorreoElectronico, NombreCompleto FROM UsuariosIT WHERE UsuarioITID = @UsuarioITID');
        return result.recordset[0] || null;
    } catch (error) {
        console.error("Error al obtener correo del técnico:", error);
        return null;
    }
};

// --- 1. POST /api/mantenimiento/ ---
// Registra un nuevo mantenimiento y envía una notificación por email.
exports.addMaintenanceRecord = async (req, res) => {
    const { EquipoID, Tipo, Descripcion, FechaProgramada, CorreoTecnicoAsignado } = req.body;
    
    // Asignamos el mantenimiento al usuario IT que está logeado (req.user.id)
    const UsuarioITID = req.user.id;

    if (!EquipoID || !Tipo || !Descripcion || !FechaProgramada) {
        return res.status(400).send({ message: 'Faltan campos obligatorios para el registro de mantenimiento.' });
    }

    try {
        const pool = await poolPromise;
        
        // --- 1. REGISTRO EN BASE DE DATOS ---
        const dbResult = await pool.request()
            .input('EquipoID', sql.Int, EquipoID)
            .input('UsuarioITID', sql.Int, UsuarioITID)
            .input('Tipo', sql.VarChar(50), Tipo)
            .input('Descripcion', sql.VarChar(500), Descripcion)
            .input('FechaProgramada', sql.DateTime, new Date(FechaProgramada))
            .query(`
                INSERT INTO Mantenimientos (EquipoID, UsuarioITID, Tipo, Descripcion, FechaProgramada, Estado, FechaCreacion)
                OUTPUT INSERTED.MantenimientoID 
                VALUES (@EquipoID, @UsuarioITID, @Tipo, @Descripcion, @FechaProgramada, 'Pendiente', GETDATE())
            `);

        const nuevoMantenimientoID = dbResult.recordset[0]?.MantenimientoID;

        // --- 2. ENVÍO DE CORREO DE NOTIFICACIÓN ---
        
        // ⚠️ En un sistema real, el CorreoTecnicoAsignado se obtendría del ID, no del body. 
        // Aquí asumimos que lo obtienes o lo pasas en la petición.
        const emailInfo = await getTechnicianEmail(UsuarioITID); // Usamos el ID del usuario logeado

        if (emailInfo) {
            const subject = `[Therapedic IT] Nuevo Mantenimiento Asignado: #${nuevoMantenimientoID}`;
            const htmlContent = `
                <h2>Se ha programado un nuevo mantenimiento</h2>
                <p><strong>Técnico Asignado:</strong> ${emailInfo.NombreCompleto}</p>
                <p><strong>Equipo ID:</strong> ${EquipoID}</p>
                <p><strong>Tipo:</strong> ${Tipo}</p>
                <p><strong>Descripción:</strong> ${Descripcion}</p>
                <p><strong>Fecha Programada:</strong> ${new Date(FechaProgramada).toLocaleString()}</p>
                <p>Por favor, revisa el sistema para confirmar y actualizar el estado.</p>
            `;

            await sendEmail(emailInfo.CorreoElectronico, subject, 'Nuevo Mantenimiento Programado', htmlContent);
        }

        res.status(201).send({ 
            message: 'Registro de mantenimiento creado y notificado con éxito.', 
            mantenimientoId: nuevoMantenimientoID
        });
        
    } catch (err) {
        console.error("Error al crear registro de mantenimiento:", err);
        res.status(500).send({ message: 'Error interno del servidor al crear el registro.' });
    }
};

// --- 3. PUT /api/mantenimiento/:id/estado ---
// Actualiza el estado de un mantenimiento 
exports.updateMaintenanceStatus = async (req, res) => {
    const { id } = req.params; // ID del Mantenimiento
    const { Estado, NotasFinales } = req.body; // Nuevo estado (ej: 'Completado') y notas
    
    if (!Estado) {
        return res.status(400).send({ message: 'El nuevo estado es obligatorio.' });
    }

    try {
        const pool = await poolPromise;

        await pool.request()
            .input('MantenimientoID', sql.Int, id)
            .input('Estado', sql.VarChar(50), Estado)
            .input('NotasFinales', sql.VarChar(500), NotasFinales || null)
            .query(`
                UPDATE Mantenimientos
                SET 
                    Estado = @Estado,
                    NotasFinales = @NotasFinales,
                    FechaFinalizacion = CASE WHEN @Estado = 'Completado' THEN GETDATE() ELSE FechaFinalizacion END
                WHERE MantenimientoID = @MantenimientoID;
            `);

        res.status(200).send({ message: `Mantenimiento ID ${id} actualizado a estado: ${Estado}.` });
    } catch (err) {
        console.error("Error al actualizar estado de mantenimiento:", err);
        res.status(500).send({ message: 'Error interno del servidor al actualizar el estado.' });
    }
};

// --- 4. GET /api/mantenimiento/equipo/:equipoId/historial ---
exports.getMaintenanceHistory = async (req, res) => {
    const { equipoId } = req.params;
    
    try {
        const pool = await poolPromise;
        const result = await pool.request()
            .input('EquipoID', sql.Int, equipoId)
            .query(`
                SELECT 
                    M.*, U.NombreCompleto AS TecnicoAsignado
                FROM 
                    Mantenimientos M
                INNER JOIN
                    UsuariosIT U ON M.UsuarioITID = U.UsuarioITID
                WHERE 
                    M.EquipoID = @EquipoID
                ORDER BY 
                    M.FechaProgramada DESC
            `);

        res.status(200).json(result.recordset);
    } catch (err) {
        console.error("Error al obtener historial de mantenimiento:", err);
        res.status(500).send({ message: 'Error interno del servidor al obtener historial.' });
    }
};

// --- 5. GET /api/mantenimiento/pendientes ---
exports.getPendingMaintenance = async (req, res) => {
    try {
        const pool = await poolPromise;
        const result = await pool.request()
            .query(`
                SELECT 
                    M.*, E.Marca, E.Modelo, E.NumeroSerie, U.NombreCompleto AS TecnicoAsignado
                FROM 
                    Mantenimientos M
                INNER JOIN 
                    Equipos E ON M.EquipoID = E.EquipoID
                INNER JOIN
                    UsuariosIT U ON M.UsuarioITID = U.UsuarioITID
                WHERE 
                    M.Estado = 'Pendiente'
                ORDER BY 
                    M.FechaProgramada ASC
            `);

        res.status(200).json(result.recordset);
    } catch (err) {
        console.error("Error al obtener mantenimientos pendientes:", err);
        res.status(500).send({ message: 'Error interno del servidor al obtener mantenimientos pendientes.' });
    }
};