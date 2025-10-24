import mongoose, { Schema } from "mongoose";

const OrderSchema = new Schema({
    orderNumber: {type: String, unique: true},
    items: [{ type: mongoose.Schema.Types.ObjectId, ref: "Item" }],
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    riderId: { type: mongoose.Schema.Types.ObjectId, ref: "Rider" },
    instructions: String,
    totalPrice: Number,
    discount: Number,
    deliveryCharges: Number,
    isFreeDelivery: Boolean,
    orderedAt: { type: Date, default: Date.now },
    deliveredAt: Date,
    cancelledAt: Date,
    estimatedDeliveryTime: Date,
    paymentMethodId: { type: mongoose.Schema.Types.ObjectId, ref: "PaymentMethod" },
    address: {
        label: String,
        address: String,
        longitude: Number,
        latitude: Number,
        isDefault: { type: Boolean, default: false }
    },
    status: {
        type: String,
        enum: ["PENDING", "ACCEPTED", "PREPARING", "ON_THE_WAY", "DELIVERED", "CANCELLED"],
        default: "PENDING"
    },
    paymentStatus: {
        type: String,
        enum: ["PENDING", "PAID", "FAILED"],
        default: "PENDING"
    }

}, { timestamps: true })

export default mongoose.model("Order", OrderSchema)