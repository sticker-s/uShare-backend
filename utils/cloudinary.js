const cloudinary = require('cloudinary').v2;

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

const generateUploadSignature = (publicId, folder) => {
    const timestamp = Math.round(new Date().getTime() / 1000);

    const paramsToSign = {
        timestamp: timestamp,
        public_id: publicId,
        folder: folder
    };

    const signature = cloudinary.utils.api_sign_request(
        paramsToSign,
        process.env.CLOUDINARY_API_SECRET
    );

    return {
        timestamp,
        signature,
        apiKey: process.env.CLOUDINARY_API_KEY,
        cloudName: process.env.CLOUDINARY_CLOUD_NAME,
        publicId,
        folder,
        uploadUrl: `https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/raw/upload`
    };
};


const deleteFromCloudinary = async (publicId, resourceType = 'raw') => {
    try {
        let res = await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
        if (res.result === 'not found' && publicId.includes('/')) {
            const baseId = publicId.split('/').pop();
            res = await cloudinary.uploader.destroy(baseId, { resource_type: resourceType });
        }
        if (res.result === 'not found') {
            const fallbackType = resourceType === 'raw' ? 'image' : 'raw';
            res = await cloudinary.uploader.destroy(publicId, { resource_type: fallbackType });
        }
        console.log(`[cloudinary cleanup] Deleted asset: ${publicId} (status: ${res.result})`);
    } catch (error) {
        console.error('[cloudinary Deletion Error]:', error.message);
    }

};

module.exports = { generateUploadSignature, deleteFromCloudinary };
