export const API_BASE = import.meta.env.VITE_API_URL || '';

export const ALLOWED_TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

export function calculatePayableFee(consultationFee, visitType) {
  const baseFee = Number(consultationFee);
  if (!Number.isFinite(baseFee) || baseFee <= 0) return 0;
  return visitType === 'video' ? Math.round(baseFee * 0.8) : baseFee;
}

export const DEMO_DOCTORS = [
  {
    _id: 'doc-1',
    name: 'Dr. Ananya Sharma',
    specialization: 'General Physician',
    consultationFee: 500,
    isAvailable: true,
  },
  {
    _id: 'doc-2',
    name: 'Dr. Rohan Patel',
    specialization: 'Cardiologist',
    consultationFee: 900,
    isAvailable: true,
  },
  {
    _id: 'doc-3',
    name: 'Dr. Meera Iyer',
    specialization: 'Dermatologist',
    consultationFee: 650,
    isAvailable: true,
  },
];

const DEMO_APPOINTMENTS_KEY = 'medislot_demo_appointments';

const INITIAL_DEMO_APPOINTMENTS = [
  {
    appointmentNo: 'MS-1001',
    doctorName: 'Dr. Ananya Sharma',
    patientName: 'Aarav Mehta',
    date: new Date().toISOString().slice(0, 10),
    timeSlot: '09:30',
    visitType: 'video',
    status: 'booked',
    fee: 400,
  },
  {
    appointmentNo: 'MS-1002',
    doctorName: 'Dr. Rohan Patel',
    patientName: 'Aarav Mehta',
    date: new Date().toISOString().slice(0, 10),
    timeSlot: '10:30',
    visitType: 'in-person',
    status: 'checked-in',
    fee: 900,
  },
  {
    appointmentNo: 'MS-1003',
    doctorName: 'Dr. Meera Iyer',
    patientName: 'Priya Nair',
    date: new Date().toISOString().slice(0, 10),
    timeSlot: '11:00',
    visitType: 'in-person',
    status: 'in-consultation',
    fee: 650,
  },
  {
    appointmentNo: 'MS-1004',
    doctorName: 'Dr. Ananya Sharma',
    patientName: 'Kabir Joshi',
    date: new Date().toISOString().slice(0, 10),
    timeSlot: '11:30',
    visitType: 'video',
    status: 'completed',
    fee: 400,
  },
  {
    appointmentNo: 'MS-1005',
    doctorName: 'Dr. Rohan Patel',
    patientName: 'Neha Verma',
    date: new Date().toISOString().slice(0, 10),
    timeSlot: '12:00',
    visitType: 'in-person',
    status: 'cancelled',
    fee: 900,
  },
];

export function isDemoToken(token) {
  return typeof token === 'string' && token.startsWith('demo-token-');
}

export function getDemoAppointments() {
  try {
    const raw = sessionStorage.getItem(DEMO_APPOINTMENTS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Ignore storage read error
  }
  return INITIAL_DEMO_APPOINTMENTS;
}

export function saveDemoAppointments(list) {
  try {
    sessionStorage.setItem(DEMO_APPOINTMENTS_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage write error
  }
}
