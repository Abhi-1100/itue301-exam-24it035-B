require('dotenv').config();
const bcrypt = require('bcrypt');
const connectDB = require('../config/db');
const User = require('../models/User');
const Doctor = require('../models/Doctor');

async function seed() {
  await connectDB();
  const doctors = [
    { name: 'Dr. Asha Mehta', specialization: 'General Medicine', consultationFee: 600, isAvailable: true },
    { name: 'Dr. Rohan Desai', specialization: 'Cardiology', consultationFee: 900, isAvailable: true },
    { name: 'Dr. Nisha Shah', specialization: 'Dermatology', consultationFee: 750, isAvailable: false }
  ];
  for (const doctor of doctors) await Doctor.updateOne({ name: doctor.name }, { $set: doctor }, { upsert: true });
  const password = process.env.SEED_DOCTOR_PASSWORD;
  if (!password) throw new Error('Set SEED_DOCTOR_PASSWORD in backend/.env before seeding.');
  const hash = await bcrypt.hash(password, 12);
  await User.updateOne({ email: 'doctor@medislot.example' }, { $set: { name: 'Dr. Asha Mehta', email: 'doctor@medislot.example', password: hash, phone: '9000000001', role: 'doctor' } }, { upsert: true });
  console.log('Seeded 3 doctors and doctor@medislot.example (password from SEED_DOCTOR_PASSWORD).');
  process.exit(0);
}

seed().catch(error => { console.error(error.message); process.exit(1); });
