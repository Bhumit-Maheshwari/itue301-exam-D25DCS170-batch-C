const mongoose = require('mongoose');
const { ALLOWED_TIME_SLOTS } = require('../models/Appointment');

const ALLOWED_VISIT_TYPES = ['in-person', 'video'];

function validateAppointment(req, res, next) {
  const { doctorId, date, timeSlot, visitType } = req.body || {};

  if (!doctorId || !mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid or missing doctorId.',
    });
  }

  if (!date || typeof date !== 'string') {
    return res.status(400).json({
      success: false,
      message: 'Appointment date is required (YYYY-MM-DD).',
    });
  }

  const datePartMatch = date.match(/^(\d{4})-(\d{2})-(\d{2})/);
  const parsedDate = datePartMatch
    ? new Date(`${datePartMatch[1]}-${datePartMatch[2]}-${datePartMatch[3]}T00:00:00.000Z`)
    : new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return res.status(400).json({
      success: false,
      message: 'Invalid appointment date.',
    });
  }

  // Compare against today's date (UTC midnight of local YYYY-MM-DD) so same-day bookings are allowed
  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
  const todayUtc = new Date(`${todayStr}T00:00:00.000Z`);

  const bookingDayStr = datePartMatch
    ? `${datePartMatch[1]}-${datePartMatch[2]}-${datePartMatch[3]}`
    : parsedDate.toISOString().slice(0, 10);
  const bookingUtc = new Date(`${bookingDayStr}T00:00:00.000Z`);

  if (bookingUtc < todayUtc) {
    return res.status(400).json({
      success: false,
      message: 'Appointment date cannot be in the past.',
    });
  }

  if (!timeSlot || !ALLOWED_TIME_SLOTS.includes(timeSlot)) {
    return res.status(400).json({
      success: false,
      message: `Invalid timeSlot. Allowed slots: ${ALLOWED_TIME_SLOTS.join(', ')}.`,
    });
  }

  if (visitType !== undefined && !ALLOWED_VISIT_TYPES.includes(visitType)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid visitType. Allowed values: in-person, video.',
    });
  }

  req.normalizedBookingDate = bookingUtc;
  return next();
}

module.exports = validateAppointment;
