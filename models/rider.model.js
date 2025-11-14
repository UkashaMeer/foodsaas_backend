import mongoose, { Schema } from "mongoose";

const RiderSchema = new Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },

    currentOrder: {
        orderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order", default: null }
    },

    status: {
        type: String,
        enum: ["ONLINE", "OFFLINE", "BUSY"],
        default: "OFFLINE"
    },

    accountStatus: {
        type: String,
        enum: ["ACTIVE", "DEACTIVE"],
        default: "DEACTIVE"
    },

    vehicleType: String,

    lastActiveAt: Date,

    currentLocation: {
        address: String,
        longitude: Number,
        latitude: Number,
        lastUpdated: { type: Date, default: Date.now }
    },

    assignedOrders: [
        { type: mongoose.Schema.Types.ObjectId, ref: "Order" }
    ],

    ordersAssignedToday: [
        { type: mongoose.Schema.Types.ObjectId, ref: "Order" }
    ],

    ordersCompletedToday: [
        { type: mongoose.Schema.Types.ObjectId, ref: "Order" }
    ],

    deliveryStats: {
        totalOrders: { type: Number, default: 0 },
        completedOrders: { type: Number, default: 0 },
        cancelledOrders: { type: Number, default: 0 },
        totalEarnings: { type: Number, default: 0 }
    }

}, { timestamps: true });

export default mongoose.model("Rider", RiderSchema);
