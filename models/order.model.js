import mongoose, { Schema } from "mongoose";

const OrderSchema = new Schema({
    orderNumber: { type: String, unique: true },
    items: [
        {
            itemId: { type: mongoose.Schema.Types.ObjectId, ref: "Item", required: true },
            quantity: { type: Number, default: 1 },
            selectedAddons: [
                {
                    categoryName: String,
                    options: [
                        {
                            name: String,
                            price: Number
                        }
                    ]
                }
            ],
            subtotal: { type: Number, required: true }
        }
    ],
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    riderId: { type: mongoose.Schema.Types.ObjectId, ref: "Rider" },
    fullName: { type: String, required: true },
    phoneNumber: { type: Number, required: true },
    email: { type: String, required: true },
    address: { type: String, required: true },
    city: { type: String, required: true },
    paymentMethod: { type: String, required: true },
    totalPrice: { type: Number, required: true },
    deliveryCharges: { type: Number, required: true },
    discount: Number,
    instructions: String,
    orderedAt: { type: Date, default: Date.now },
    pickedUpAt: Date,
    onTheWayAt: Date,
    deliveredAt: Date,
    cancelledAt: Date,
    estimatedDeliveryTime: Date,

    stripePaymentIntentId: String,
    stripeClientSecret: String,
    stripeCustomerId: String,

    status: {
        type: String,
        enum: ["PENDING", "ACCEPTED", "PREPARING", "ON_THE_WAY", "DELIVERED", "CANCELLED"],
        default: "PENDING"
    },
    paymentStatus: {
        type: String,
        enum: ["PENDING", "PAID", "FAILED"],
        default: "PENDING"
    },
    transactionId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Transaction"
    },

}, { timestamps: true })

export default mongoose.model("Order", OrderSchema)