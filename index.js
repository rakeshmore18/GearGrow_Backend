// index.js
const express = require("express");
const cors = require("cors");
const db = require("./config/db"); // Import database connection
const authRoutes = require("./routes/auth"); // Import auth routes
const profileRoutes = require("./routes/profile"); // Import profile routes
const equipmentRoutes = require("./routes/equipment.routes");
const bookingRoutes = require("./routes/booking.routes");

const app = express();
const PORT = 3000;

// // Middleware
app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());

// Connect to MongoDB
db.connect();

// Use Routes
app.use('/api/auth', authRoutes);
app.use('/api', profileRoutes);
app.use('/api', equipmentRoutes);
app.use('/api/bookings', bookingRoutes);

// Test Route
app.get("/", (req, res) => res.send("Hello from backend server! 🚀"));

app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
