const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');

const { poolPromise } = require('./db'); // Importa la promesa de la pool
const { setLogLevel } = require('msnodesqlv8'); // Solo para depuración si usas mssql o similar

// Importar rutas
const authRoutes = require('./routes/auth.routes');
const equipoRoutes = require('./routes/equipo.routes'); 
const inventarioRoutes = require('./routes/inventario.routes'); 
const mantenimientoRoutes = require('./routes/mantenimiento.routes'); // <--- 1. Importar el nuevo módulo

const app = express();
const port = 5000;

// Middleware
app.use(cors());
app.use(bodyParser.json());

// Log de depuración de SQL
// setLogLevel('Debug'); // Descomentar solo si necesitas depuración avanzada

// Conexión a DB (Solo para asegurar que se inicia el pool al arrancar)
poolPromise.catch(err => {
    console.error("Fallo la conexión inicial de la base de datos:", err);
});


// Definición de Rutas
app.use('/api/auth', authRoutes);             // Rutas de Login y Usuario autenticado
app.use('/api/equipos', equipoRoutes);        // Rutas para PCs, Laptops, Responsivas, etc.
app.use('/api/inventario', inventarioRoutes); // Rutas para Mouse, Teclados, Consumibles.
app.use('/api/mantenimiento', mantenimientoRoutes); // <--- 2. Conectar el nuevo módulo

// Ruta de prueba
app.get('/', (req, res) => {
    res.send('API de IT Manager de Therapedic está en funcionamiento!');
});

// Iniciar servidor
app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
});