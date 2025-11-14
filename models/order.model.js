import mongoose, { Schema } from "mongoose";

const OrderSchema = new Schema({

    orderNumber: { type: String, unique: true },

    // Items in the order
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

    // Customer who placed the order
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },

    // Rider assigned to this order
    riderId: { type: mongoose.Schema.Types.ObjectId, ref: "Rider", default: null },

    // Shipping Details
    fullName: { type: String, required: true },
    phoneNumber: { type: Number, required: true },
    email: { type: String, required: true },
    address: { type: String, required: true },
    city: { type: String },

    // Pricing
    totalPrice: { type: Number, required: true },
    deliveryCharges: { type: Number, required: true },
    discount: Number,

    instructions: String,

    // Payment
    paymentMethod: { type: String, required: true },
    paymentStatus: {
        type: String,
        enum: ["PENDING", "PAID", "FAILED"],
        default: "PENDING"
    },

    stripePaymentIntentId: String,
    stripeClientSecret: String,
    stripeCustomerId: String,

    transactionId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Transaction"
    },

    // Order delivery timeline
    orderedAt: { type: Date, default: Date.now },
    assignedAt: Date,
    pickedUpAt: Date,
    onTheWayAt: Date,
    deliveredAt: Date,
    cancelledAt: Date,

    estimatedDeliveryTime: Date,

    // Main status tracking
    status: {
        type: String,
        enum: [
            "PENDING",          // User placed order
            "ACCEPTED",         // Admin/restaurant accepted
            "ASSIGNED",         // Assigned to a rider
            "PICKED_BY_RIDER",  // Rider picked up order
            "ON_THE_WAY",       // Rider delivering
            "DELIVERED",        // Delivered
            "CANCELLED"
        ],
        default: "PENDING"
    }

}, { timestamps: true });

export default mongoose.model("Order", OrderSchema);
