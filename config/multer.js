// backend/config/multer.js
const multer = require('multer');

// Configure storage to use memory storage,
// which is required for handling files as buffers 
// before uploading them to Supabase.
const storage = multer.memoryStorage();

const upload = multer({ 
    storage: storage,
    limits: { 
        // Optional: Limit file size to 5MB
        fileSize: 5 * 1024 * 1024 
    }
});

module.exports = upload;
