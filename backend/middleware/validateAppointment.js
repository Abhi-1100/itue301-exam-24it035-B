const mongoose = require('mongoose');
const slots = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];

module.exports = function validateAppointment(req, res, next) {
  const { doctorId, date, timeSlot, visitType = 'in-person' } = req.body;
  if (!mongoose.isValidObjectId(doctorId)) return res.status(400).json({ success: false, message: 'A valid doctorId is required.' });
  if (!date || Number.isNaN(Date.parse(date))) return res.status(400).json({ success: false, message: 'A valid date is required.' });
  const day = new Date(date);
  const today = new Date();
  const requestedUTC = Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate());
  const todayUTC = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  if (Number.isNaN(day.getTime()) || requestedUTC < todayUTC) return res.status(400).json({ success: false, message: 'Appointment date cannot be in the past.' });
  if (!slots.includes(timeSlot)) return res.status(400).json({ success: false, message: 'Choose one of the allowed time slots.' });
  if (!['in-person', 'video'].includes(visitType)) return res.status(400).json({ success: false, message: 'visitType must be in-person or video.' });
  next();
};
