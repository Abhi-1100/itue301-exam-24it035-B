const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const safeUser = user => ({ id: user._id, name: user.name, email: user.email, phone: user.phone, role: user.role });

exports.register = async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;
    if (!name || !email || !password || !phone) return res.status(400).json({ success: false, message: 'Name, email, password and phone are required.' });
    const hash = await bcrypt.hash(password, 12);
    const user = await User.create({ name, email, password: hash, phone, role: 'patient' });
    return res.status(201).json({ success: true, user: safeUser(user) });
  } catch (error) { next(error); }
};

exports.login = async (req, res, next) => {
  try {
    const user = await User.findOne({ email: String(req.body.email || '').toLowerCase() }).select('+password');
    if (!user || !(await bcrypt.compare(req.body.password || '', user.password))) return res.status(401).json({ success: false, message: 'Email or password is incorrect.' });
    const token = jwt.sign({ id: user._id.toString(), role: user.role }, process.env.JWT_SECRET, { expiresIn: '1h' });
    return res.status(200).json({ success: true, token, user: safeUser(user) });
  } catch (error) { next(error); }
};
