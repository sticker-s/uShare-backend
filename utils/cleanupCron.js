const Item = require('../models/Item');
const Room = require('../models/Room');
const Device = require('../models/Device');
const { deleteFromCloudinary } = require('../utils/cloudinary');

const KILLED_ROOM_RETENTION_MS = 24 * 60 * 60 * 1000;

const startCleanupTask = () => {
    setInterval(async () => {
        try {
            const now = new Date();
            const expiredItems = await Item.find({
                expiresAt: { $lte: now }
            });
            for (const item of expiredItems) {
                if (item.type === 'file' && item.fileData) {
                  const publicId = item.fileData.publicId || item.fileData.cloudinaryPublicId;
                  if (publicId) {
                    const resourceType = item.fileData.mimeType?.startsWith('image/') ? 'image' : 'raw';
                    await deleteFromCloudinary(publicId, resourceType);
                    console.log(`[Cleanup] Purged expired cloud asset: ${publicId}`);
                  }
                }
                await Item.findByIdAndDelete(item._id);
            }

            const killedCutoff = new Date(Date.now() - KILLED_ROOM_RETENTION_MS);
            const oldKilledRooms = await Room.find({
                status: 'killed',
                killedAt: { $lte: killedCutoff }
            }).select('_id');

            if (oldKilledRooms.length > 0) {
                const roomIds = oldKilledRooms.map((r) => r._id);
                await Device.deleteMany({ roomId: { $in: roomIds } });
                await Room.deleteMany({ _id: { $in: roomIds } });
            }
        } catch (error) {
            console.error('[cleanup error]: ', error.message);
        }
    }, 60 * 1000);
};


module.exports = startCleanupTask;
