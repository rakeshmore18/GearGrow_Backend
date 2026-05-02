// Import necessary packages
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const { createClient } = require('@supabase/supabase-js');
const passwordValidator = require("password-validator");
const nodemailer = require("nodemailer");
//const { OAuth2Client } = require('google-auth-library');
const Recommendation = require('./models/Recommendation');
const { OAuth2Client } = require('google-auth-library');
// --- Model Imports ---
const User = require('./models/User'); // Moved User model to its own file
const EquipmentModel = require('./models/EquipmentModel');
const Booking = require('./models/Booking');
const Conversation = require('./models/Conversation');
const Message = require('./models/Message');
const twilio = require('twilio');
// --- Basic Server Setup ---
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: ["http://localhost:5173", "http://localhost:5174"],
    methods: ["GET", "POST"],
  },
});
// --- Configuration & Secrets ---
// const MONGO_URI = "mongodb+srv://RAKESH:RAKESHNODE@cluster0.t0nogls.mongodb.net/GearGrow?retryWrites=true&w=majority";
const MONGO_URI = "mongodb://127.0.0.1:27017/GearGrow"; // Fallback to local MongoDB due to Atlas ENOTFOUND error
const JWT_SECRET = "your_jwt_secret_here";
const PORT = process.env.PORT || 3000;
const GOOGLE_CLIENT_ID = "544554807569-eogsjmc8a1cvc8hjfciarfcbjojgqncj.apps.googleusercontent.com";

// Google Auth Client
const client = new OAuth2Client(GOOGLE_CLIENT_ID);

// Supabase config
const supabaseUrl = "https://rdzwuyyabcbmqmwdlchj.supabase.co";
const supabaseKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJkend1eXlhYmNibXFtd2RsY2hqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTg4MTEwNTQsImV4cCI6MjA3NDM4NzA1NH0.NhLecaZdWKFgVGaDzeBr_sz_c_FIDNAZWnY8ufoycxQ";
const supabase = createClient(supabaseUrl, supabaseKey);

// Nodemailer setup


// --- Middleware ---
app.use(cors({ origin: ["http://localhost:5173", "http://localhost:5174"], credentials: true }));
app.use(express.json());

mongoose.connect(MONGO_URI)
  .then(() => console.log("✅ Connected to MongoDB Atlas"))
  .catch((err) => console.error("❌ MongoDB connection error:", err));

const passwordSchema = new passwordValidator();
passwordSchema.is().min(8).is().max(15).has().uppercase().has().lowercase().has().digits().has().symbols().not().spaces();

const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) return res.status(401).json({ message: "Access token required" });
    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ message: "Invalid or expired token" });
        req.user = user;
        next();
    });
};
function getCurrentSeason() {
    const month = new Date().getMonth(); // 0 = January, 11 = December
    if (month >= 5 && month <= 9) { // June to October
        return 'Kharif';
    } else if (month >= 10 || month <= 2) { // October to March
        return 'Rabi';
    } else { // March to June
        return 'Zaid';
    }
}
// --- ROUTES ---
app.get('/api/recommendations', async (req, res) => {
    try {
        const currentSeason = getCurrentSeason();
        const region = req.query.region || 'Maharashtra'; // Default to Maharashtra

        const recommendations = await Recommendation.find({
            season: currentSeason,
            region: region
        });

        // Get a unique list of equipment categories from the rules
        const uniqueCategories = [...new Set(recommendations.map(r => r.equipmentCategory))];

        res.json({
            season: currentSeason,
            recommendedCategories: uniqueCategories
        });

    } catch (error) {
        console.error("Error fetching recommendations:", error);
        res.status(500).json({ message: 'Failed to get recommendations.' });
    }
});
app.post("/api/auth/google", async (req, res) => {
  try {
    const { credential } = req.body;
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    const { name, email, sub: googleId } = payload;

    // Check if the user already exists in your database
    let user = await User.findOne({ email: email });

    if (user) {
      // If the user exists, create a token and log them in
      const token = jwt.sign({ id: user._id, email: user.email }, JWT_SECRET, { expiresIn: "1d" });
      res.json({
        message: `Welcome back, ${user.name}`,
        token,
        name: user.name,
        isProfileComplete: true,
      });
    } else {
      // If it's a new user, send back their profile data so they can complete registration
      res.json({
        message: "New user, please complete your profile.",
        isProfileComplete: false,
        profile: { name, email, googleId },
      });
    }
  } catch (error) {
    console.error("Google auth error on backend:", error);
    res.status(400).json({ message: "Google sign-in failed. Please try again." });
  }
});
/* ---------------- USER & AUTH ROUTES ---------------- */
app.post("/api/auth/register", async (req, res) => {
    try {
        const { name, email, phone, password, city, state, agreeToTerms } = req.body;
        const failedRules = passwordSchema.validate(password, { list: true });
        if (failedRules.length > 0) {
            return res.status(400).json({ message: "Password is not strong enough." });
        }
        if (!agreeToTerms) return res.status(400).json({ message: "Please agree to terms" });
        const existingUser = await User.findOne({ email });
        if (existingUser) return res.status(400).json({ message: "User already exists" });
        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = new User({ name, email, phone, password: hashedPassword, city, state, agreeToTerms });
        await newUser.save();
        res.status(201).json({ message: "✅ User registered successfully", name: newUser.name });
    } catch (err) {
        res.status(500).json({ message: "❌ Error registering user" });
    }
});

app.post("/api/auth/login", async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email });
        if (!user || !user.password) return res.status(401).json({ message: "Invalid email or password" });
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(401).json({ message: "Invalid email or password" });
        const token = jwt.sign({ id: user._id, email: user.email }, JWT_SECRET, { expiresIn: "1d" });
        res.status(200).json({ message: `✅ Welcome, ${user.name}`, token, name: user.name });
    } catch (err) {
        res.status(500).json({ message: "❌ Error logging in" });
    }
});

app.post("/api/auth/google", async (req, res) => {
    try {
        const { credential } = req.body;
        const ticket = await client.verifyIdToken({
            idToken: credential,
            audience: GOOGLE_CLIENT_ID,
        });
        const payload = ticket.getPayload();
        const { name, email, sub: googleId, picture } = payload;
        let user = await User.findOne({ email: email });
        if (user) {
            const token = jwt.sign({ id: user._id, email: user.email }, JWT_SECRET, { expiresIn: "1d" });
            res.json({
                message: `Welcome back, ${user.name}`,
                token,
                name: user.name,
                isProfileComplete: true,
            });
        } else {
            res.json({
                message: "New user, please complete your profile.",
                isProfileComplete: false,
                profile: { name, email, googleId, picture },
            });
        }
    } catch (error) {
        res.status(400).json({ message: "Google sign-in failed. Please try again." });
    }
});

app.post("/api/auth/complete-registration", async (req, res) => {
    try {
        const { name, email, phone, password, city, state, agreeToTerms, googleId } = req.body;
        const failedRules = passwordSchema.validate(password, { list: true });
        if (failedRules.length > 0) {
            return res.status(400).json({ message: "Password is not strong enough." });
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = new User({
            name, email, phone, password: hashedPassword, city, state, agreeToTerms, googleId,
        });
        await newUser.save();
        const token = jwt.sign({ id: newUser._id, email: newUser.email }, JWT_SECRET, { expiresIn: "1d" });
        res.status(201).json({ message: "Registration complete!", token, name: newUser.name });
    } catch (error) {
        res.status(500).json({ message: "Error completing registration." });
    }
});
app.get("/api/profile", authenticateToken, async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('-password');
        if (!user) return res.status(404).json({ message: "User not found" });
        res.json(user);
    } catch (error) {
        res.status(500).json({ message: "Error fetching profile" });
    }
});


/* ---------------- EQUIPMENT ROUTES ---------------- */
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }
});

app.post("/api/equipment", authenticateToken, upload.array("images", 3), async (req, res) => {
    try {
        // Log the body to confirm the structure
        console.log("Received body:", req.body);
        console.log("Received files:", req.files);

        // Upload images to Supabase first
        const images = [];
        if (req.files && req.files.length > 0) {
            for (const file of req.files) {
                const fileName = `${Date.now()}-${file.originalname}`;
                const { error: uploadError } = await supabase.storage.from('EQP').upload(fileName, file.buffer, {
                    contentType: file.mimetype // It's good practice to set the content type
                });

                if (uploadError) {
                    // Be more specific with your errors
                    console.error("Supabase Upload Error:", uploadError);
                    throw new Error("Failed to upload image to storage.");
                }

                const { data } = supabase.storage.from('EQP').getPublicUrl(fileName);
                images.push(data.publicUrl);
            }
        }

        // CORRECT WAY to construct the document
        const newEquipment = new EquipmentModel({
            name: req.body.name,
            category: req.body.category,
            description: req.body.description,
            images: images,
            owner: req.user.id,
            specifications: {
                brand: req.body['specifications.brand'], // Access using bracket notation
                model: req.body['specifications.model'],
                year: req.body['specifications.year'],
                condition: req.body['specifications.condition'],
            },
            location: {
                city: req.body['location.city'],
                state: req.body['location.state'],
            },
            availability: {
                forSale: req.body['availability.forSale'] === 'true',
                forRent: req.body['availability.forRent'] === 'true',
            },
            pricing: {
                sale: Number(req.body['pricing.sale']),
                rentPerDay: Number(req.body['pricing.rentPerDay']),
            },
        });

        await newEquipment.save();
        res.status(201).json(newEquipment);
    } catch (error) {
        // **Important:** Log the actual error to see the real cause in your terminal
        console.error("Error adding equipment:", error); 
        res.status(500).json({ message: "Failed to add equipment", error: error.message });
    }
});

app.get("/api/equipment", async (req, res) => {
  try {
    const allEquipment = await EquipmentModel.find().populate("owner", "name email");
    res.json(allEquipment);
  } catch (error) {
    res.status(500).json({ message: "Error fetching equipment" });
  }
});
app.get('/api/equipment/my', authenticateToken, async (req, res) => {
  try {
    // The authenticateToken middleware already ensures req.user.id exists.
    // If it didn't, it would have rejected the request already.
    const userId = req.user.id;

    // Find all equipment owned by the user
    const equipment = await EquipmentModel.find({ owner: userId })
      .sort({ createdAt: -1 }) // 💡 Sort by newest first
      .populate('owner', 'name email profilePicture'); // 💡 Populate owner's details

    // If no equipment is found, this will correctly return an empty array []
    res.json(equipment);

  } catch (error) {
    // Log the detailed error for debugging on the server
    console.error('Error fetching user equipment:', error); 

    // Send a generic, user-friendly error to the client
    res.status(500).json({ message: 'Failed to fetch your equipment.' });
  }
});


// Get single equipment by ID (Generic route is second)
app.get("/api/equipment/:id", async (req, res) => {
  try {
    const equipment = await EquipmentModel.findById(req.params.id).populate("owner", "name email");
    if (!equipment) {
      return res.status(404).json({ message: "Equipment not found" });
    }
    res.json(equipment);
  } catch (err) {
    console.error("Error fetching equipment details:", err);
    res.status(500).json({ message: "Error fetching equipment details" });
  }
});

// Delete equipment by ID (Protected)
app.delete("/api/equipment/:id", authenticateToken, async (req, res) => {
  try {
    const equipmentId = req.params.id;
    const userId = req.user.id;

    // Find the equipment first to verify ownership
    const equipment = await EquipmentModel.findById(equipmentId);

    // 1. Check if the equipment exists
    if (!equipment) {
      return res.status(404).json({ message: "Equipment not found." });
    }

    // 2. Security Check: Ensure the logged-in user is the owner
    if (equipment.owner.toString() !== userId) {
      return res.status(403).json({ message: "Authorization failed. You are not the owner of this equipment." });
    }

    // 3. If all checks pass, delete the equipment
    await EquipmentModel.findByIdAndDelete(equipmentId);

    res.json({ message: "Equipment deleted successfully." });

  } catch (error) {
    console.error("Error deleting equipment:", error);
    res.status(500).json({ message: "Server error while trying to delete equipment." });
  }
});
/* ---------------- CHAT ROUTES ---------------- */
app.get('/api/chat/conversations', authenticateToken, async (req, res) => {
  try {
    const conversations = await Conversation.find({ participants: req.user.id }).populate('participants', 'name email');
    res.json(conversations);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching conversations' });
  }
});

app.get('/api/chat/conversations/:conversationId', authenticateToken, async (req, res) => {
  try {
    const messages = await Message.find({ conversationId: req.params.conversationId }).sort('createdAt');
    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching messages' });
  }
});

// /* ---------------- BOOKING ROUTES ---------------- */
// async function sendBookingConfirmationEmails(booking) {
//   await booking.populate([{ path: 'user', select: 'name email' }, { path: 'owner', select: 'name email' }, { path: 'equipment', select: 'name' }]);
//   const { user, owner, equipment, startDate, endDate } = booking;
//   await transporter.sendMail({
//     from: '"GearGrow" <your-email@gmail.com>',
//     to: user.email,
//     subject: `Booking Confirmed for ${equipment.name}`,
//     html: `<h3>Hi ${user.name},</h3><p>Your booking request for ${equipment.name} from ${startDate.toDateString()} to ${endDate.toDateString()} has been sent!</p>`
//   });
//   await transporter.sendMail({
//     from: '"GearGrow" <your-email@gmail.com>',
//     to: owner.email,
//     subject: `New Booking Request for your ${equipment.name}`,
//     html: `<h3>Hi ${owner.name},</h3><p>You have a new booking request from ${user.name} for your equipment: ${equipment.name}. Please visit your dashboard to respond.</p>`
//   });
// }


app.delete('/api/bookings/cancel/:id', authenticateToken ,async (req, res) => {
    // Find the booking by its ID from the URL parameters
    const booking = await Booking.findById(req.params.id);

    // 1. Check if the booking actually exists
    if (!booking) {
        res.status(404); // Not Found
        throw new Error('Booking request not found.');
    }

    // 2. Security Check: Make sure the person cancelling is the one who created it.
    //    The `protect` middleware should add the logged-in user's info to `req.user`.
    if (booking.user.toString() !== req.user.id) {
        res.status(403); // Forbidden
        throw new Error('You are not authorized to cancel this request.');
    }

    // 3. Logic Check: You can only cancel requests that are still 'pending'.
    if (booking.status !== 'pending') {
        res.status(400); // Bad Request
        throw new Error(`Cannot cancel a request with status '${booking.status}'.`);
    }

    // 4. If all checks pass, delete the document from the database.
   // Call .deleteOne() on the specific booking document you found
await booking.deleteOne();

    // Send a success response
    res.status(200).json({ 
        success: true, 
        message: 'Booking request successfully cancelled.' 
    });
});



app.post('/api/bookings/request', authenticateToken, async (req, res) => {
  try {
    const { equipmentId, ownerId, startDate, endDate, totalAmount } = req.body;

    // Log the incoming data to see what the server is receiving
    console.log("Received booking request body:", req.body);
    console.log("User ID from token:", req.user.id);

    const newBooking = new Booking({
      equipment: equipmentId,
      user: req.user.id, // Comes from authenticateToken middleware
      owner: ownerId,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      totalAmount,
      status: 'pending',
    });

    await newBooking.save();

  
    res.status(201).json({ message: 'Booking request sent successfully!', booking: newBooking });

  } catch (error) {
    // THIS IS THE MOST IMPORTANT PART FOR DEBUGGING
    console.error("--- BOOKING CREATION FAILED ---");
    console.error(error); // This will print the exact error to your terminal
    console.error("-----------------------------");

    res.status(500).json({ message: 'Failed to create booking request.', error: error.message });
  }
});

app.get('/api/bookings/my-bookings', authenticateToken, async (req, res) => {
    try {
      const bookings = await Booking.find({ user: req.user.id }).populate('equipment', 'name images').populate('owner', 'name phone' ).sort({ createdAt: -1 });
      res.json(bookings);
    } catch (error) {
      res.status(500).json({ message: 'Error fetching your bookings' });
    }
});

app.get('/api/bookings/owner', authenticateToken, async (req, res) => {
  try {
    const bookings = await Booking.find({ owner: req.user.id }).populate('equipment', 'name images').populate('user', 'name').sort({ createdAt: -1 });
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching owner bookings.' });
  }
});


const TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID;
const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN;
const TWILIO_PHONE_NUMBER = process.env.TWILIO_PHONE_NUMBER;
const twilioClient = twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);

// --- SMS Helper Function ---
async function sendSms(to, body) {
    // Make sure the 'to' number is in E.164 format (e.g., +919876543210)
    // You might need to add logic here to format phone numbers from your DB if they aren't stored correctly.
    if (!to) {
        console.warn("SMS not sent: No phone number provided.");
        return;
    }

    try {
        const message = await twilioClient.messages.create({
            body: body,
            from: +16203178934,
            to: to, // Ensure this includes the country code, e.g., +91...
        });
        console.log(`✅ SMS sent successfully to ${to}. SID: ${message.sid}`);
    } catch (error) {
        console.error(`❌ Failed to send SMS to ${to}. Error:`, error.message);
    }
}

// REPLACE your old status update route with this one
app.put('/api/bookings/:bookingId/status', authenticateToken, async (req, res) => {
    try {
        const { bookingId } = req.params;
        const { status } = req.body; // e.g., 'confirmed' or 'rejected'

        // 1. Find the booking and check ownership
        const booking = await Booking.findById(bookingId);
        if (!booking) {
            return res.status(404).json({ message: 'Booking not found.' });
        }
        if (booking.owner.toString() !== req.user.id) {
            return res.status(403).json({ message: 'Not authorized to update this booking.' });
        }

        // 2. Update the status and save
        booking.status = status;
        await booking.save();

        // 3. Fetch full details for notification
        const populatedBooking = await Booking.findById(bookingId)
            .populate('user', 'name phone')
            .populate('owner', 'name phone')
            .populate('equipment', 'name');

        if (!populatedBooking) {
             // This is unlikely but good to handle
             return res.json(booking);
        }
        
        // 4. Send SMS Notifications
        const { user, owner, equipment } = populatedBooking;
        const statusText = status.charAt(0).toUpperCase() + status.slice(1); // Capitalizes status -> "Confirmed"

        // Message to the user who booked
        const userMessage = `Hi ${user.name}, the status of your booking for '${equipment.name}' has been updated to: ${statusText}.`;
        sendSms(user.phone, userMessage);

        // Confirmation message to the owner
        const ownerMessage = `Hi ${owner.name}, you have successfully updated the booking for '${equipment.name}' to: ${statusText}.`;
        sendSms(owner.phone, ownerMessage);


        // 5. Send response to the client
        res.json(populatedBooking);

    } catch (error) {
        console.error("Error updating booking status:", error);
        res.status(500).json({ message: 'Error updating booking status.' });
    }
});

app.get('/api/equipment/:equipmentId/bookings', async (req, res) => {
  try {
    const bookings = await Booking.find({ equipment: req.params.equipmentId, status: 'confirmed' });
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching booked dates.' });
  }
});

/* ---------------- SOCKET.IO LOGIC ---------------- */
io.on('connection', (socket) => {
  console.log('✅ A user connected:', socket.id);
  socket.on('joinRoom', ({ userId, ownerId }) => {
    const roomName = [userId, ownerId].sort().join('-');
    socket.join(roomName);
  });
  socket.on('sendMessage', async ({ roomName, senderId, receiverId, content }) => {
    try {
      let conversation = await Conversation.findOne({ participants: { $all: [senderId, receiverId] } });
      if (!conversation) {
        conversation = new Conversation({ participants: [senderId, receiverId] });
        await conversation.save();
      }
      const newMessage = new Message({
        conversationId: conversation._id,
        sender: senderId,
        receiver: receiverId,
        content: content,
      });
      await newMessage.save();
      io.to(roomName).emit('receiveMessage', newMessage);
    } catch (error) {
      console.error('Error saving message:', error);
    }
  });
  socket.on('disconnect', () => {
    console.log('❌ User disconnected:', socket.id);
  });
});

/* ---------------- SERVER START ---------------- */
app.get("/", (req, res) => res.send("Hello from backend server! 🚀"));
server.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));