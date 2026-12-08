const express = require('express');
const router = express.Router();
const deviceAuth = require('../middleware/deviceAuth');
const roomController = require('../controllers/roomController');

router.post('/create', roomController.createRoom);
router.delete('/:roomId', deviceAuth, roomController.killRoom);

module.exports = router;
