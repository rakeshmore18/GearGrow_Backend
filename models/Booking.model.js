const mongoose = require('mongoose');

const BookingSchema = new mongoose.Schema({
    equipment: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Equipment',
        required: true,
    },
    requester: { // The user who wants to rent/buy the equipment
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    owner: { // The user who owns the equipment
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    startDate: {
        type: Date,
        required: true,
    },
    endDate: {
        type: Date,
        required: true,
    },
    totalAmount: {
        type: Number,
        required: true,
    },
    status: {
        type: String,
        enum: ['Pending', 'Accepted', 'Rejected', 'Completed', 'Cancelled'],
        default: 'Pending',
    },
    // Optional: Reference to the chat thread started about this booking
    chatThreadId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Chat',
        required: false,
    }
}, {
    timestamps: true,
});

const BookingModel = mongoose.model('Booking', BookingSchema);

module.exports = BookingModel;