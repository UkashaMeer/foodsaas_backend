import mongoose, { Schema } from "mongoose";

const TransactionSchema = new Schema({
    orderId: {type: mongoose.Schema.Types.ObjectId, ref: "Order"},
    userId: {type: mongoose.Schema.Types.ObjectId, ref: "User"},
    amount: Number,
    method: String,
    status: String,
}, { timestamps: true })

export default mongoose.model("Transaction", TransactionSchema)