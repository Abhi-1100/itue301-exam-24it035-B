const crypto = require('crypto');
const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const appointmentEvents = require('../events/appointmentEvents');

const utcDay = input => {
  const parsed = new Date(input);
  return new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate()));
};
const makeAppointmentNo = () => `MS${Date.now()}${String(crypto.randomInt(0, 10000)).padStart(4, '0')}`;

exports.book = async (req, res, next) => {
  try {
    const { doctorId, date, timeSlot, visitType = 'in-person' } = req.body;
    const doctor = await Doctor.findById(doctorId);
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found.' });
    if (!doctor.isAvailable) return res.status(400).json({ success: false, message: 'This doctor is currently unavailable.' });
    const day = utcDay(date);
    const clash = await Appointment.exists({ doctorId, date: day, timeSlot, status: { $ne: 'cancelled' } });
    if (clash) return res.status(409).json({ success: false, message: 'This time slot is already occupied. Choose another slot.' });
    const fee = Math.round(doctor.consultationFee * (visitType === 'video' ? 0.8 : 1));
    const appointment = await Appointment.create({ appointmentNo: makeAppointmentNo(), patientId: req.user.id, doctorId, date: day, timeSlot, visitType, fee });
    const responseAppointment = { ...appointment.toObject(), doctorId: { _id: doctor._id, name: doctor.name, specialization: doctor.specialization } };
    res.status(201).json({ success: true, appointment: responseAppointment });
    setImmediate(() => appointmentEvents.emit('appointment-booked', { appointmentNo: appointment.appointmentNo, doctorName: doctor.name, date: day.toISOString().slice(0, 10), timeSlot }));
  } catch (error) { next(error); }
};

exports.mine = async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id }).populate('doctorId', 'name specialization').sort({ date: -1, createdAt: -1 });
    return res.status(200).json({ success: true, appointments });
  } catch (error) { next(error); }
};

exports.cancel = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ success: false, message: 'Appointment not found.' });
    if (appointment.patientId.toString() !== req.user.id) return res.status(403).json({ success: false, message: 'Only the appointment owner can cancel it.' });
    if (appointment.status !== 'booked') return res.status(400).json({ success: false, message: 'Only booked appointments can be cancelled.' });
    appointment.status = 'cancelled';
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');
    return res.status(200).json({ success: true, appointment });
  } catch (error) { next(error); }
};

const progression = ['booked', 'checked-in', 'in-consultation', 'completed'];
exports.updateStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!progression.includes(status)) return res.status(400).json({ success: false, message: 'Invalid appointment status.' });
    const appointment = mongoose.isValidObjectId(req.params.id)
      ? await Appointment.findById(req.params.id)
      : await Appointment.findOne({ appointmentNo: req.params.id });
    if (!appointment) return res.status(404).json({ success: false, message: 'Appointment not found.' });
    const currentIndex = progression.indexOf(appointment.status);
    if (currentIndex < 0 || progression.indexOf(status) !== currentIndex + 1) return res.status(400).json({ success: false, message: 'Status must move forward one step at a time.' });
    appointment.status = status;
    await appointment.save();
    return res.status(200).json({ success: true, appointment });
  } catch (error) { next(error); }
};
