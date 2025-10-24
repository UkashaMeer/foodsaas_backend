import mongoose, { Schema } from "mongoose";

const UserSchema = new Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, index: true },
    phoneNumber: { type: String, required: true, unique: true, sparse: true },
    password: {type: String, required: true},
    profilePicture: String,
    salt: String,
    dateOfBirth: Date,
    gender: { type: String, enum: ["MALE", "FEMALE", "OTHER"], default: "MALE" },
    otpCode: String,
    otpExpiresAt: Date,
    isPhoneVerified: { type: Boolean, default: false },
    isEmailVerified: { type: Boolean, default: false },
    role: { type: String, enum: ["CUSTOMER", "OWNER", "RIDER"], default: "CUSTOMER" },
    lastlogin: Date,

    addresses: [
        {
            label: String,
            address: String,
            longitude: Number,
            latitude: Number,
            isDefault: {type: Boolean, default: false}
        }
    ],

    orderType: { type: String, enum: ["DELIVERY", "PICKUP"], default: "DELIVERY" },
    paymentMethodId: [ { type: mongoose.Schema.Types.ObjectId, ref: "PaymentMethod"} ],
    status: { type: String, enum: ["ACTIVE", "BLOCKED", "INACTIVE"], default: "ACTIVE" },
}, { timestamps: true })

export default mongoose.model("User", UserSchema)