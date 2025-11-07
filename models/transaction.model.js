import mongoose, { Schema } from "mongoose";

const TransactionSchema = new Schema({
    // References
    orderId: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: "Order",
    },
    userId: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: "User",
        required: true 
    },
    
    // Payment Details
    amount: {
        type: Number,
        required: true
    },
    currency: {
        type: String,
        default: "PKR"
    },
    method: {
        type: String,
        enum: ["card", "cod", "easypaisa", "jazzcash"],
        required: true
    },
    
    // Status
    status: {
        type: String,
        enum: ["pending", "processing", "completed", "failed", "refunded", "cancelled"],
        default: "pending"
    },
    
    // Stripe Specific Fields (if card payment)
    stripePaymentIntentId: String,
    stripeCustomerId: String,
    stripePaymentMethod: String,
    
    // Transaction Metadata
    transactionId: String, // Your custom transaction ID
    gatewayTransactionId: String, // Gateway's transaction ID
    
    // Fee Information
    gatewayFee: Number,
    netAmount: Number,
    
    // Additional Details
    description: String,
    metadata: Schema.Types.Mixed, // For any additional data
    
    // Timestamps
    paidAt: Date,
    failedAt: Date,
    refundedAt: Date
    
}, { 
    timestamps: true 
});

// Index for better query performance
TransactionSchema.index({ userId: 1, createdAt: -1 });
TransactionSchema.index({ orderId: 1 });
TransactionSchema.index({ status: 1 });
TransactionSchema.index({ stripePaymentIntentId: 1 });

export default mongoose.model("Transaction", TransactionSchema);