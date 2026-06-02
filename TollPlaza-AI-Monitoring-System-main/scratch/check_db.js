const pool = require('./server/config/db');

async function checkDb() {
  try {
    const [cameras] = await pool.query('SELECT * FROM cameras');
    console.log('Cameras:', cameras);
    const [lanes] = await pool.query('SELECT * FROM toll_lanes');
    console.log('Lanes:', lanes);
    const [vehicles] = await pool.query('SELECT * FROM vehicles LIMIT 5');
    console.log('Vehicles (first 5):', vehicles);
    process.exit(0);
  } catch (err) {
    console.error('Error:', err);
    process.exit(1);
  }
}

checkDb();
