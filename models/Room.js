const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema({
    name: { type: String, default: "My Room" },
    status: { type: String, enum: ['active', 'killed'], default: 'active' },
    killedAt: { type: Date, default: null },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Room', roomSchema);