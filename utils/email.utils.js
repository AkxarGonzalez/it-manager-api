const nodemailer = require('nodemailer');

// Configuración del transportador de Nodemailer
// ⚠️ ATENCIÓN: Debes reemplazar 'user' y 'pass' con tus credenciales de correo electrónico
const transporter = nodemailer.createTransport({
    service: 'gmail', // O el servicio que uses (ej: 'outlook', 'smtp.yourdomain.com')
    auth: {
        user: 'tu_correo@gmail.com', 
        pass: 'tu_contraseña_o_app_password' // Usa la contraseña de aplicación si usas Gmail
    }
});

/**
 * Función para enviar un correo electrónico.
 * @param {string} to - Destinatario del correo.
 * @param {string} subject - Asunto del correo.
 * @param {string} text - Contenido del correo en texto plano.
 * @param {string} html - Contenido del correo en formato HTML.
 */
exports.sendEmail = async (to, subject, text, html) => {
    try {
        let info = await transporter.sendMail({
            from: '"IT Therapedic Manager" <tu_correo@gmail.com>', // Remitente
            to: to, // Lista de destinatarios
            subject: subject, // Asunto
            text: text, // Contenido en texto plano (fallback)
            html: html // Contenido en HTML
        });

        console.log("Mensaje enviado: %s", info.messageId);
        return { success: true, messageId: info.messageId };

    } catch (error) {
        console.error("Error al enviar el correo:", error);
        // Si hay un error, devolvemos 'success: false' para que el controlador lo sepa
        return { success: false, error: error.message };
    }
};