require('dotenv').config();
const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/auth');
const vehicleRoutes = require('./routes/vehicles');
const transactionRoutes = require('./routes/transactions');
const tollLaneRoutes = require('./routes/tollLanes');
const cameraRoutes = require('./routes/cameras');
const alertRoutes = require('./routes/alerts');
const dashboardRoutes = require('./routes/dashboard');
const notificationRoutes = require('./routes/notifications');
const anprRoutes = require('./routes/anpr');
const trafficRoutes = require('./routes/traffic');
const vehicleEntryRoutes = require('./routes/vehicleEntries');
const blacklistRoutes = require('./routes/blacklist');
const passRoutes = require('./routes/passes');
const walletRoutes = require('./routes/wallet');
const banRoutes = require('./routes/bans');
const snapshotRoutes = require('./routes/snapshots');
const receiptRoutes = require('./routes/receipts');
const gpsRoutes = require('./routes/gps');
const backupRoutes = require('./routes/backup');
const pricingRoutes = require('./routes/pricing');
const securityRoutes = require('./routes/security');
const userRoutes = require('./routes/users');
const settingsRoutes = require('./routes/settings');
const syncSchema = require('./config/schemaSync');


const app = express();

// Sync Database Schema on Startup
syncSchema();

app.use(cors());
app.use(express.json());

// Serve uploaded files statically
app.use('/uploads', express.static('uploads'));

app.use('/api/auth', authRoutes);
app.use('/api/vehicles', vehicleRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/toll-lanes', tollLaneRoutes);
app.use('/api/lanes', tollLaneRoutes);
app.use('/api/cameras', cameraRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/anpr', anprRoutes);
app.use('/api/traffic', trafficRoutes);
app.use('/api/vehicle-entries', vehicleEntryRoutes);
app.use('/api/blacklist', blacklistRoutes);
app.use('/api/passes', passRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/bans', banRoutes);
app.use('/api/snapshots', snapshotRoutes);
app.use('/api/receipts', receiptRoutes);
app.use('/api/gps', gpsRoutes);
app.use('/api/backup', backupRoutes);
app.use('/api/pricing', pricingRoutes);
app.use('/api/security', securityRoutes);
app.use('/api/users', userRoutes);
app.use('/api/settings', settingsRoutes);


app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date() });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
