import mongoose, { Schema } from "mongoose";

const RiderSchema = new Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    currentOrderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order" },
    isAvailable: Boolean,
    isActive: Boolean,
    vehicleType: String,
    lastActiveAt: Date,
    currentLocation: {
        address: String,
        longitude: Number,
        latitude: Number,
    },
    verificationStatus: {
        type: String,
        enum: ["PENDING", "VERIFIED", "SUSPENDED"],
        default: "PENDING"
    },
    assignedOrders: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Order"
        }
    ],
    ordersAssignedToday: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Order"
        }
    ],
    ordersCompletedToday: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Order"
        }
    ]
}, { timestamps: true })

export default mongoose.model("Rider", RiderSchema)