const Booking = require('../models/Booking.model');

// --- Helper: Centralized Error Response ---
const respondWithError = (res, statusCode, message) => {
    console.error(message);
    res.status(statusCode).json({ message });
};

// @route POST /api/bookings/request
// @desc Create a new booking request (Renter/Buyer action)
// @access Private (Requires JWT)
exports.createBookingRequest = async (req, res) => {
    const { equipmentId, ownerId, startDate, endDate, totalAmount } = req.body;
    const requesterId = req.user._id;

    if (!equipmentId || !ownerId || !startDate || !endDate || !totalAmount) {
        return respondWithError(res, 400, 'Missing required fields for booking request.');
    }

    if (requesterId.toString() === ownerId.toString()) {
        return respondWithError(res, 400, 'You cannot request your own equipment.');
    }

    try {
        const newBooking = new Booking({
            equipment: equipmentId,
            requester: requesterId,
            owner: ownerId,
            startDate: new Date(startDate),
            endDate: new Date(endDate),
            totalAmount,
            status: 'Pending',
        });

        await newBooking.save();

        res.status(201).json({ 
            message: 'Booking request successfully placed. Waiting for owner confirmation.',
            booking: newBooking,
        });

    } catch (error) {
        respondWithError(res, 500, `Server failed to create booking request: ${error.message}`);
    }
};

// @route GET /api/bookings/my-requests
// @desc Get all requests sent by the current user (Renter/Buyer view)
// @access Private (Requires JWT)
exports.getMySentRequests = async (req, res) => {
    const requesterId = req.user._id;

    try {
        const requests = await Booking.find({ requester: requesterId })
            .populate('equipment', 'name images')
            .populate('owner', 'name username')
            .sort({ createdAt: -1 }); // Show newest first

        res.json({ requests });

    } catch (error) {
        respondWithError(res, 500, `Server failed to retrieve sent requests: ${error.message}`);
    }
};

// @route GET /api/equipment/:id/bookings
// @desc Get all confirmed/booked dates for a specific equipment (Public view)
// @access Public
exports.getBookingsForEquipment = async (req, res) => {
    const { id } = req.params;
    try {
        const bookings = await Booking.find({
            equipment: id,
            status: { $in: ['Accepted', 'Completed'] } // only consider accepted or completed as booked
        }).select('startDate endDate');
        res.json(bookings);
    } catch (error) {
        respondWithError(res, 500, `Server failed to retrieve bookings: ${error.message}`);
    }
};

// @route GET /api/bookings/owner-requests
// @desc Get all requests received by the current user (Owner view)
// @access Private (Requires JWT)
exports.getOwnerReceivedRequests = async (req, res) => {
    const ownerId = req.user._id;

    try {
        const requests = await Booking.find({ owner: ownerId })
            .populate('equipment', 'name images')
            .populate('requester', 'name username')
            .sort({ status: 1, createdAt: -1 }); // Pending first, then newest

        res.json({ requests });

    } catch (error) {
        respondWithError(res, 500, `Server failed to retrieve received requests: ${error.message}`);
    }
};

const twilio = require('twilio'); // Import Twilio

// --- TWILIO SETUP ---
// Initialize Twilio client with credentials from .env file
const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);


// --- Helper: Send SMS Notification ---
// This function handles sending the SMS and logs errors without crashing the app.
const sendSmsNotification = async (to, body) => {
    if (!to || !body) {
        console.log('Skipping SMS: Missing phone number or message body.');
        return;
    }
    try {
        await client.messages.create({
            body: body,
            from: process.env.TWILIO_PHONE_NUMBER,
            to: to,
        });
        console.log(`Successfully sent SMS to ${to}`);
    } catch (error) {
        console.error(`Failed to send SMS to ${to}:`, error.message);
    }
};


// @route   PATCH /api/bookings/status/:bookingId
// @desc    Update the status of a booking request (Owner action)
// @access  Private (Requires JWT)
exports.updateBookingStatus = async (req, res) => {
    const { bookingId } = req.params;
    const { status } = req.body;
    const ownerId = req.user._id;

    if (!['Accepted', 'Rejected', 'Completed'].includes(status)) {
        return respondWithError(res, 400, 'Invalid status value.');
    }

    try {
        // STEP 1: Find the booking and populate related user/equipment data.
        // This is crucial to get phone numbers and names for the SMS messages.
        const booking = await Booking.findById(bookingId)
            .populate('owner', 'name phone')
            .populate('requester', 'name phone') 
            .populate('equipment', 'name');

        if (!booking) {
            return respondWithError(res, 404, 'Booking request not found.');
        }

        // Security check: Only the actual owner can modify the status.
        // We use booking.owner._id because 'owner' is now a populated object.
        if (booking.owner._id.toString() !== ownerId.toString()) {
            return respondWithError(res, 403, 'Not authorized to modify this booking.');
        }

        // Only allow status changes from 'Pending'.
        if (booking.status !== 'Pending') {
            return respondWithError(res, 400, `Cannot modify request with status: ${booking.status}`);
        }

        // Update status and save.
        booking.status = status;
        await booking.save();

        // --- TWILIO NOTIFICATION LOGIC ---

        // STEP 2: Prepare customized messages for both the owner and the requester.
        let ownerMessage;
        let requesterMessage;
        const equipmentName = booking.equipment.name;
        const requesterName = booking.requester.name;

        switch (status) {
            case 'Accepted':
                ownerMessage = `You have ACCEPTED the booking for '${equipmentName}' from ${requesterName}. Please coordinate with them.`;
                requesterMessage = `Great news! Your booking request for '${equipmentName}' has been ACCEPTED by the owner.`;
                break;
            case 'Rejected':
                ownerMessage = `You have REJECTED the booking for '${equipmentName}' from ${requesterName}.`;
                requesterMessage = `Unfortunately, your booking request for '${equipmentName}' has been REJECTED.`;
                break;
            case 'Completed':
                ownerMessage = `The rental of '${equipmentName}' by ${requesterName} is now marked as COMPLETED.`;
                requesterMessage = `Your rental of '${equipmentName}' is now complete. Thanks for using our service!`;
                break;
        }

        // STEP 3: Send the SMS notifications concurrently.
        const ownerPhone = booking.owner.phone;
        const requesterPhone = booking.requester.phone;

        await Promise.all([
            sendSmsNotification(ownerPhone, ownerMessage),
            sendSmsNotification(requesterPhone, requesterMessage)
        ]);
        
        // --- END OF TWILIO LOGIC ---

        let message = `Request has been ${status.toLowerCase()}. Notifications have been sent.`;
        res.json({ message, booking });

    } catch (error) {
        respondWithError(res, 500, `Server failed to update booking status: ${error.message}`);
    }
};

// ... your other controller functions (createBookingRequest, etc.) would go here ...