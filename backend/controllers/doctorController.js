const NodeCache = require('node-cache');
const Doctor = require('../models/Doctor');

const doctorCache = new NodeCache({ stdTTL: 60, checkperiod: 15 });
const CACHE_KEY = 'doctors:all';

exports.list = async (req, res, next) => {
  try {
    const cached = doctorCache.get(CACHE_KEY);
    if (cached) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({ success: true, doctors: cached });
    }
    const doctors = await Doctor.find().sort({ name: 1 }).lean();
    doctorCache.set(CACHE_KEY, doctors);
    res.set('X-Cache', 'MISS');
    return res.status(200).json({ success: true, doctors });
  } catch (error) { next(error); }
};

exports.update = async (req, res, next) => {
  try {
    const allowed = {};
    if (typeof req.body.isAvailable === 'boolean') allowed.isAvailable = req.body.isAvailable;
    if (req.user.id === req.params.id && req.body.consultationFee !== undefined) allowed.consultationFee = req.body.consultationFee;
    if (!Object.keys(allowed).length) return res.status(400).json({ success: false, message: 'Provide isAvailable or your consultationFee.' });
    const doctor = await Doctor.findByIdAndUpdate(req.params.id, allowed, { new: true, runValidators: true });
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found.' });
    doctorCache.del(CACHE_KEY);
    return res.status(200).json({ success: true, doctor });
  } catch (error) { next(error); }
};

exports._cache = doctorCache;
