const Room = require('../models/Room');
const Device = require('../models/Device');
const Item = require('../models/Item');
const PairingCode = require('../models/PairingCode');
const PairingRequest = require('../models/PairingRequest');
const { deleteFromCloudinary } = require('../utils/cloudinary');
const { generateRawToken, hashToken } = require('../utils/cryptoUtils');

exports.createRoom = async (req, res) => {
    try {
        const { roomName, deviceName } = req.body;
        //* create room
        const newRoom = await Room.create({ name: roomName || 'My Room' });

        //* generate token
        const rawToken = generateRawToken();
        const tokenHash = hashToken(rawToken);

        //* save the owner device record
        const ownerDevice = await Device.create({
            roomId: newRoom._id,
            name: deviceName || 'host device',
            tokenHash: tokenHash,
            role: 'owner'
        });

        //* return the raw secret token(only sent once!!!)
        res.status(201).json({
            success: true,
            roomId: newRoom._id,
            roomName: newRoom.name,
            rawToken: rawToken,
            ownerDevice: {
                id: ownerDevice._id,
                name: ownerDevice.name,
                role: ownerDevice.role
            }
        });

    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.killRoom = async (req, res) => {
    try {
        const { roomId } = req.params;

        if (req.device.role !== 'owner') {
            return res.status(403).json({
                success: false,
                error: 'Only the room owner can kill the room'
            });
        }

        if (roomId && req.roomId.toString() !== roomId) {
            return res.status(403).json({
                success: false,
                error: 'Permission denied for this room'
            });
        }

        const fileItems = await Item.find({ roomId: req.roomId, type: 'file' });
        for (const item of fileItems) {
            const publicId = item.fileData?.cloudinaryPublicId || item.fileData?.publicId;
            if (publicId) {
                const resourceType = item.fileData.mimeType?.startsWith('image/') ? 'image' : 'raw';
                await deleteFromCloudinary(publicId, resourceType);
            }
        }

        await Item.deleteMany({ roomId: req.roomId });
        await PairingCode.deleteMany({ roomId: req.roomId });
        await PairingRequest.deleteMany({ roomId: req.roomId });
        await Device.findByIdAndDelete(req.device._id);

        const remainingMembers = await Device.countDocuments({ roomId: req.roomId });
        if (remainingMembers === 0) {
            await Room.findByIdAndDelete(req.roomId);
        } else {
            await Room.findByIdAndUpdate(req.roomId, {
                status: 'killed',
                killedAt: new Date()
            });
        }

        res.status(200).json({
            success: true,
            message: 'Room killed successfully'
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};