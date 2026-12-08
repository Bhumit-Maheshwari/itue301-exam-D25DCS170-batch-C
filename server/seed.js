require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Doctor = require('./models/Doctor');
const Appointment = require('./models/Appointment');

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
    name: 'Dr. Kabir Nair',
    specialization: 'Pediatrician',
    consultationFee: 600,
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

  const doctorDocs = [];
  for (const doc of SEED_DOCTORS) {
    const savedDoc = await Doctor.findOneAndUpdate(
      { name: doc.name },
      { $setOnInsert: doc },
      { upsert: true, new: true }
    );
    doctorDocs.push(savedDoc);
  }

  const passwordHashPatient = await bcrypt.hash('Patient@123', 10);
  const passwordHashDoctor = await bcrypt.hash('Doctor@123', 10);
  const passwordHashAdmin = await bcrypt.hash('Admin@123', 10);

  const users = [
    {
      name: 'Aarav Mehta',
      email: 'patient@medislot.in',
      password: passwordHashPatient,
      phone: '9876543210',
      role: 'patient',
    },
    {
      name: 'Riya Shah',
      email: 'patient2@medislot.in',
      password: passwordHashPatient,
      phone: '9876543211',
      role: 'patient',
    },
    {
      name: 'Dr. Ananya Sharma',
      email: 'doctor@medislot.in',
      password: passwordHashDoctor,
      phone: '9876501234',
      role: 'doctor',
    },
    {
      name: 'Dr. Rohan Patel',
      email: 'doctor2@medislot.in',
      password: passwordHashDoctor,
      phone: '9876505678',
      role: 'doctor',
    },
    {
      name: 'Clinic Admin',
      email: 'admin@medislot.in',
      password: passwordHashAdmin,
      phone: '9876599999',
      role: 'admin',
    },
  ];

  const userDocs = [];
  for (const u of users) {
    const savedUser = await User.findOneAndUpdate(
      { email: u.email },
      { $setOnInsert: u },
      { upsert: true, new: true }
    );
    userDocs.push(savedUser);
  }

  const existingAppts = await Appointment.countDocuments();
  if (existingAppts === 0 && doctorDocs.length >= 3 && userDocs.length >= 2) {
    const patient1 = userDocs.find((u) => u.email === 'patient@medislot.in');
    const patient2 = userDocs.find((u) => u.email === 'patient2@medislot.in');

    const today = new Date();
    const tomorrow = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + 1));
    const dayAfter = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + 2));

    await Appointment.insertMany([
      {
        appointmentNo: 'MS-100101',
        patientId: patient1._id,
        doctorId: doctorDocs[0]._id,
        date: tomorrow,
        timeSlot: '09:30',
        visitType: 'video',
        fee: Math.round(doctorDocs[0].consultationFee * 0.8),
        status: 'booked',
      },
      {
        appointmentNo: 'MS-100102',
        patientId: patient1._id,
        doctorId: doctorDocs[1]._id,
        date: dayAfter,
        timeSlot: '10:30',
        visitType: 'in-person',
        fee: doctorDocs[1].consultationFee,
        status: 'checked-in',
      },
      {
        appointmentNo: 'MS-100103',
        patientId: patient2._id,
        doctorId: doctorDocs[2]._id,
        date: tomorrow,
        timeSlot: '11:00',
        visitType: 'in-person',
        fee: doctorDocs[2].consultationFee,
        status: 'completed',
      },
    ]);
  }

  await Appointment.syncIndexes();

  console.log('Seed completed successfully:');
  console.log('  Doctors seeded:', doctorDocs.length);
  console.log('  Patient 1 -> patient@medislot.in  / Patient@123');
  console.log('  Patient 2 -> patient2@medislot.in / Patient@123');
  console.log('  Doctor 1  -> doctor@medislot.in   / Doctor@123');
  console.log('  Doctor 2  -> doctor2@medislot.in  / Doctor@123');
  console.log('  Admin     -> admin@medislot.in    / Admin@123');

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
