import mongoose, { Schema } from "mongoose";

const PaymentMethodModel = new Schema({
    userId: {type: mongoose.Schema.Types.ObjectId, ref: "User"},
    type: { 
        type: String,
        enum: ["COD", "CARD", "WALLET"],
        default: "COD",
     },
     provider: String,
     last4: String,
     isDefault: Boolean
}, { timestamps: true })


export default mongoose.model("PaymentMethod", PaymentMethodModel)