const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const appointmentEvents = require('../events/appointmentEvents');

const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

function generateAppointmentNo() {
  const timestampPart = Date.now().toString().slice(-6);
  const randomDigits = Math.floor(100 + Math.random() * 900);
  return `MS-${timestampPart}${randomDigits}`;
}

function findAppointmentQuery(idOrNo) {
  if (mongoose.isValidObjectId(idOrNo)) {
    return { _id: idOrNo };
  }
  return { appointmentNo: idOrNo };
}

async function bookAppointment(req, res, next) {
  try {
    const { doctorId, timeSlot, visitType = 'in-person' } = req.body;
    const date = req.normalizedBookingDate;

    const doctor = await Doctor.findById(doctorId);
    if (!doctor || !doctor.isAvailable) {
      return res.status(400).json({
        success: false,
        message: !doctor
          ? 'Selected doctor does not exist.'
          : `${doctor.name} is currently unavailable for appointments.`,
      });
    }

    const existingSlot = await Appointment.findOne({
      doctorId,
      date,
      timeSlot,
      status: { $ne: 'cancelled' },
    });

    if (existingSlot) {
      return res.status(409).json({
        success: false,
        message: `Slot ${timeSlot} with ${doctor.name} is already taken on this date.`,
      });
    }

    const fee =
      visitType === 'video'
        ? Math.round(doctor.consultationFee * 0.8)
        : doctor.consultationFee;

    const appointmentNo = generateAppointmentNo();

    const appointment = await Appointment.create({
      appointmentNo,
      patientId: req.user.id,
      doctorId: doctor._id,
      date,
      timeSlot,
      visitType,
      fee,
      status: 'booked',
    });

    await appointment.populate('doctorId', 'name specialization');

    // Emit async reminder event without awaiting so 201 returns immediately
    appointmentEvents.emit('appointment-booked', {
      appointmentNo: appointment.appointmentNo,
      doctorName: doctor.name,
      date: appointment.date,
      timeSlot: appointment.timeSlot,
    });

    return res.status(201).json({
      success: true,
      appointment,
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'This doctor and time slot is already booked.',
      });
    }
    return next(err);
  }
}

async function getMyAppointments(req, res, next) {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .populate('doctorId', 'name specialization')
      .sort({ date: -1, createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: appointments.length,
      appointments,
    });
  } catch (err) {
    return next(err);
  }
}

async function cancelAppointment(req, res, next) {
  try {
    const appointment = await Appointment.findOne(findAppointmentQuery(req.params.id));
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own appointment.',
      });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel an appointment with status '${appointment.status}'.`,
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization consultationFee');

    return res.status(200).json({
      success: true,
      appointment,
    });
  } catch (err) {
    return next(err);
  }
}

async function updateAppointmentStatus(req, res, next) {
  try {
    const appointment = await Appointment.findOne(findAppointmentQuery(req.params.id));
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    const expectedNext = NEXT_STATUS[appointment.status];
    if (!expectedNext) {
      return res.status(400).json({
        success: false,
        message: `Appointment with status '${appointment.status}' cannot be advanced further.`,
      });
    }

    if (req.body?.status && req.body.status !== expectedNext) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from '${appointment.status}' to '${req.body.status}'. Next valid status is '${expectedNext}'.`,
      });
    }

    appointment.status = expectedNext;
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization consultationFee');
    await appointment.populate('patientId', 'name email phone');

    return res.status(200).json({
      success: true,
      appointment,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  bookAppointment,
  getMyAppointments,
  cancelAppointment,
  updateAppointmentStatus,
};
