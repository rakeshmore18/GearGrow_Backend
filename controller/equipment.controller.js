// backend/controllers/equipment.controller.js

const EquipmentModel = require('../models/Equipment.model'); 
// NOTE: You must define and configure the 'supabase' client in a file like 'config/supabase.js'
// and ensure 'upload' middleware (e.g., multer) is defined and used in your routes.
const supabase = require('../config/supabase'); 

// Controller to fetch equipment belonging to the logged-in user
exports.getMyEquipment = async (req, res) => {
    // req.user is available here due to the 'protect' middleware
    const ownerId = req.user._id; 

    try {
        // Populate owner data to show username on the frontend list
        const equipments = await EquipmentModel.find({ owner: ownerId }).populate("owner", "username");
        
        res.json({ equipments });
        
    } catch (error) {
        console.error("Error fetching user equipment:", error);
        res.status(500).json({ message: "Server failed to retrieve user equipment list." });
    }
};

// --- CRUD Operations ---

// Logic for POST /api/equipment (Protected by 'protect' and 'upload.array')
exports.addEquipment = async (req, res) => {
    // req.user is available here due to the 'protect' middleware
    if (!req.user) return res.status(401).json({ message: "Unauthorized to add equipment." });
    
    try {
        const images = [];
        
        // 1. Image Upload Logic (uses req.files from multer/upload middleware)
        if (req.files?.length) {
            for (const file of req.files) {
                const fileName = `${Date.now()}-${file.originalname}`;
                const filePath = `EQP/${fileName}`;
                
                // Assuming 'supabase' is configured globally and imported
                const { error: uploadError } = await supabase.storage.from("EQP").upload(filePath, file.buffer, {
                    contentType: file.mimetype,
                });
                
                if (uploadError) {
                    throw new Error("Supabase upload failed: " + uploadError.message);
                }
                
                const { data: publicUrlData } = supabase.storage.from("EQP").getPublicUrl(filePath);
                images.push(publicUrlData.publicUrl);
            }
        }

        // 2. Create Mongoose Document
        const equipment = new EquipmentModel({
            // Data from req.body (parsed by urlencoded/json middleware)
            name: req.body.name,
            category: req.body.category,
            description: req.body.description,
            
            // Nested data parsing (common with multipart/form-data)
            specifications: {
                brand: req.body["specifications.brand"],
                model: req.body["specifications.model"],
                year: Number(req.body["specifications.year"]),
                condition: req.body["specifications.condition"],
            },
            location: {
                city: req.body["location.city"],
                state: req.body["location.state"],
            },
            availability: {
                // Ensure boolean conversion is correct for form data
                forSale: req.body["availability.forSale"] === "true",
                forRent: req.body["availability.forRent"] === "true",
            },
            pricing: {
                sale: Number(req.body["pricing.sale"]),
                rentPerDay: Number(req.body["pricing.rentPerDay"]),
            },
            images,
            owner: req.user._id, // Set the owner ID from the JWT payload
        });

        await equipment.save();
        res.status(201).json({ message: "✅ Equipment added successfully", equipment });

    } catch (err) {
        console.error("Error adding equipment:", err);
        // Return a 400 for validation or a 500 for server/upload errors
        res.status(500).json({ message: "❌ Error adding equipment. Details: " + err.message });
    }
};

// Logic for DELETE /api/equipment/:id (Protected by 'protect')
exports.deleteEquipment = async (req, res) => {
    const equipmentId = req.params.id;
    const ownerId = req.user._id;

    try {
        // Find the equipment by ID and ensure the current user is the owner
        const equipment = await EquipmentModel.findOneAndDelete({
            _id: equipmentId,
            owner: ownerId,
        });

        if (!equipment) {
            // Return 404 if not found, or 403 if found but owner doesn't match
            return res.status(404).json({ message: "Equipment not found or you do not have permission to delete it." });
        }

        // Optionally, add logic here to delete images from Supabase Storage

        res.status(200).json({ message: "Equipment deleted successfully." });

    } catch (error) {
        console.error("Error deleting equipment:", error);
        res.status(500).json({ message: "Server error during equipment deletion." });
    }
};

// --- General Public Routes ---

// Logic for GET /api/equipment (Public browsing)
exports.getAllEquipment = async (req, res) => {
    // Populate owner to show basic info (username, email)
    const equipment = await EquipmentModel.find().populate("owner", "username email");
    res.json(equipment);
};

// Logic for GET /api/equipment/:id (Public detail view)
exports.getEquipmentById = async (req, res) => {
    const equipment = await EquipmentModel.findById(req.params.id).populate("owner", "username email");
    if (!equipment) return res.status(404).json({ message: "Equipment not found" });
    res.json(equipment);
};
