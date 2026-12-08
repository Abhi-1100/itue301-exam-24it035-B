require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const requestLogger = require('./middleware/requestLogger');
const errorHandler = require('./middleware/errorHandler');
const registerReminderListener = require('./listeners/reminderListener');

const app = express();
app.use(requestLogger);
app.use(cors());
app.use(express.json());
app.get('/api/v1/health', (req, res) => res.status(200).json({ success: true, message: 'MediSlot API is running.' }));
app.use('/api/v1/auth', require('./routes/authRoutes'));
app.use('/api/v1/doctors', require('./routes/doctorRoutes'));
app.use('/api/v1/appointments', require('./routes/appointmentRoutes'));
app.use((req, res) => res.status(404).json({ success: false, message: 'Route not found.' }));
app.use(errorHandler);

async function start() {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is required');
  await connectDB();
  registerReminderListener();
  const port = Number(process.env.PORT) || 5000;
  return app.listen(port, () => console.log(`[API] listening on ${port}`));
}

if (require.main === module) start().catch(error => { console.error(`[STARTUP] ${error.message}`); process.exit(1); });
module.exports = { app, start };
