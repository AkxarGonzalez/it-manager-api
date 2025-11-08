const sql = require('mssql');

const config = {
    server: 'localhost\\SQLEXPRESS', 
    database: 'TherapedicITManager',
    user: 'it_api_user', 
    password: 'therapedic2070',
    options: {
        encrypt: false,
        trustServerCertificate: true
    }
};

const poolPromise = new sql.ConnectionPool(config)
    .connect()
    .then(pool => {
        console.log('✅ Conectado a SQL Server correctamente');
        return pool;
    })
    .catch(err => {
        console.error('❌ Error de conexión a SQL Server:', err.message);
    });

module.exports = { sql, poolPromise };
