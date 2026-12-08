require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Doctor = require('./models/Doctor');

const SEED_DOCTORS = [
  {
    name: 'Dr. Ananya Sharma',
    specialization: 'General Physician',
    consultationFee: 500,
    isAvailable: true,
  },
  {
    name: 'Dr. Rohan Patel',
    specialization: 'Cardiologist',
    consultationFee: 900,
    isAvailable: true,
  },
  {
    name: 'Dr. Meera Iyer',
    specialization: 'Dermatologist',
    consultationFee: 650,
    isAvailable: true,
  },
  {
    name: 'Dr. Vikram Desai',
    specialization: 'Orthopedic Surgeon',
    consultationFee: 800,
    isAvailable: false,
  },
];

async function seed() {
  await connectDB();

  for (const doc of SEED_DOCTORS) {
    await Doctor.findOneAndUpdate(
      { name: doc.name },
      { $setOnInsert: doc },
      { upsert: true, new: true }
    );
  }

  const users = [
    {
      name: 'Aarav Mehta',
      email: 'patient@medislot.in',
      password: await bcrypt.hash('Patient@123', 10),
      phone: '9876543210',
      role: 'patient',
    },
    {
      name: 'Dr. Ananya Sharma',
      email: 'doctor@medislot.in',
      password: await bcrypt.hash('Doctor@123', 10),
      phone: '9876501234',
      role: 'doctor',
    },
    {
      name: 'Clinic Admin',
      email: 'admin@medislot.in',
      password: await bcrypt.hash('Admin@123', 10),
      phone: '9876599999',
      role: 'admin',
    },
  ];

  for (const u of users) {
    await User.findOneAndUpdate(
      { email: u.email },
      { $setOnInsert: u },
      { upsert: true, new: true }
    );
  }

  console.log('Seed completed successfully:');
  console.log('  Patient -> patient@medislot.in / Patient@123');
  console.log('  Doctor  -> doctor@medislot.in  / Doctor@123');
  console.log('  Admin   -> admin@medislot.in   / Admin@123');

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
