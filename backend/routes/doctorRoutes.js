const router = require('express').Router();
const controller = require('../controllers/doctorController');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
router.get('/', controller.list);
router.patch('/:id', authGuard, authorize('doctor'), controller.update);
module.exports = router;
