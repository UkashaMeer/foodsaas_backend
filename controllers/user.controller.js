import bcrypt from "bcryptjs"
import fs from "fs"
import userModel from "../models/user.model.js"
import { sendEmail } from "../utils/email.util.js"
import { otpGenerator } from "../utils/otpGenerator.util.js"
import { createToken } from "../utils/jwt.util.js"
import cloudinary from "../config/cloudinary.js"
import cartitemModel from "../models/cartitem.model.js"

export const Register = async (req, res) => {
    try {
        const { name, email, phoneNumber, password, addresses, guestId } = req.body

        if (!name || !email || !phoneNumber || !password) {
            return res.status(400).json({
                status: 400,
                error: "All fields are required"
            })
        }

        const existingUser = await userModel.findOne({
            $or: [
                { email: email.toLowerCase() },
                { phoneNumber: phoneNumber }
            ]
        })

        if (existingUser) {
            return res.status(409).json({
                status: 409,
                error: "User with this email or phone number already exists"
            })
        }

        const hashedPassword = await bcrypt.hash(password, 12)

        const userData = {
            name: name.trim(),
            email: email.toLowerCase().trim(),
            phoneNumber: phoneNumber.trim(),
            password: hashedPassword,
            salt: "bcrypt",
            isEmailVerified: false
        }

        console.log("📍 Processing addresses:", addresses)
        console.log("📍 Processing guestId:", guestId)

        if (addresses && Array.isArray(addresses) && addresses.length > 0) {
            console.log("📍 Processing addresses:", addresses)

            userData.addresses = addresses.map((addr, index) => ({
                label: addr.label || `Address ${index + 1}`,
                address: addr.address,
                longitude: addr.longitude,
                latitude: addr.latitude,
                isDefault: addr.isDefault || (index === 0)
            }))
        } else {
            userData.addresses = []
        }

        console.log("👤 Final user data:", userData)

        const user = await userModel.create(userData)

        const { otp, otpExpiresAt } = otpGenerator()
        user.otpCode = otp
        user.otpExpiresAt = otpExpiresAt
        await user.save()
        await sendEmail(email, "Verify Your Email", `<p>Your verification code is:</p><h2>${otp}</h2>`)

        let cartItems = []
        if (guestId) {
            cartItems = await cartitemModel.find({ guestId: guestId })

            for (let cartItem of cartItems) {
                cartItem.userId = user?._id
                cartItem.guestId = null
                await cartItem.save()
            }
        }

        return res.status(201).json({
            status: 201,
            user: user,
            cartItems
        })

    } catch (err) {
        return res.status(500).json({
            status: 500,
            error: "Internal Server Error"
        })
    }
}


export const VerifyEmail = async (req, res) => {
    try {

        const { email, otp } = req.body

        const user = await userModel.findOne({ email })

        if (user.isEmailVerified) {
            return res.status(400).json({
                status: 400,
                error: "Email Already Verified!"
            })
        }

        if (user.otpCode !== otp) {
            return res.status(400).json({
                status: 400,
                error: "Invalid OTP!"
            })
        }

        if (user.otpExpiresAt < Date.now()) {
            return res.status(400).json({
                status: 400,
                error: "OTP Expired!"
            })
        }

        user.isEmailVerified = true
        user.otpCode = null
        user.otpExpiresAt = null

        await user.save()

        const token = createToken(user)

        return res.status(200).json({
            status: 200,
            message: "OTP Verfied Successfully.",
            token: token
        })


    } catch (err) {
        console.error(`Verify Email Error: ${err}`)
        return res.status(500).json({
            status: 500,
            error: "Internal Server Error."
        })
    }
}

export const Login = async (req, res) => {
    try {
        const { email, password, guestId } = req.body

        if (!email || !password) {
            return res.status(400).json({
                status: 400,
                error: "Invalid Inputs"
            })
        }

        const user = await userModel.findOne({ email })

        if (!user) {
            return res.status(404).json({
                status: 404,
                error: "User Not Found!"
            })
        }

        if (!user.isEmailVerified) {
            return res.status(400).json({
                status: 400,
                error: "Please verify your email before logging in."
            })
        }

        if (!user) {
            return res.status(404).json({
                status: 404,
                error: "User Not Found"
            });
        }
        const isMatch = await bcrypt.compare(password, user.password)

        if (!isMatch) {
            return res.status(400).json({
                status: 400,
                error: "Invalid Password"
            })
        }

        let cartItems = []
        if (guestId) {
            cartItems = await cartitemModel.find({ guestId: guestId })

            for (let cartItem of cartItems) {
                cartItem.userId = user._id
                cartItem.guestId = null
                await cartItem.save()
            }
        }

        const token = createToken(user)

        return res.status(200).json({
            status: 200,
            message: "Login Successfully.",
            token: token,
            cartItems,
            data: {
                _id: user._id,
                name: user.name,
                email: user.email,
                phoneNumber: user.phoneNumber,
                isEmailVerified: user.isEmailVerified,
                role: user.role,
                orderType: user.orderType,
                status: user.status,
                addresses: user.addresses
            }
        })



    } catch (err) {
        console.error(`Login Error: ${err}`)
        return res.status(500).json({
            status: 500,
            error: "Internal Server Error."
        })
    }
}

export const ResendOTP = async (req, res) => {
    try {

        const { email } = req.body
        if (!email) return res.status(400).json({
            status: 400,
            error: "Invalid Email!"
        })
        const user = await userModel.findOne({ email })
        if (!user) return res.status(400).json({
            status: 400,
            error: "User not found"
        })

        const { otp, otpExpiresAt } = otpGenerator()
        user.otpCode = otp
        user.otpExpiresAt = otpExpiresAt
        await user.save()

        await sendEmail(email, "Verify Your Email", `<p>Your verification code is:</p><h2>${otp}</h2>`)


        return res.status(200).json({
            status: 200,
            message: "OTP Resend Successfully",
        })


    } catch (err) {
        console.error(`Resend OTP Error: ${err}`)
        return res.status(500).json({
            status: 500,
            error: "Internal Server Error."
        })
    }
}


export const ForgetPassword = async (req, res) => {
    try {
        const { email } = req.body
        if (!email) return res.status(400).json({
            status: 400,
            error: "Invalid Email!"
        })

        const user = await userModel.findOne({ email })
        if (!user) return res.status(400).json({
            status: 400,
            error: "User not found"
        })

        const { otp, otpExpiresAt } = otpGenerator()
        user.otpCode = otp
        user.otpExpiresAt = otpExpiresAt
        await user.save()

        await sendEmail(email, "Verify Your Email", `<p>Your verification code is:</p><h2>${otp}</h2>`)


        return res.status(200).json({
            status: 200,
            message: "OTP Sent Successfully To Your Email",
        })
    }
    catch (err) {
        console.error(`Forget Password Error: ${err}`)
        return res.status(500).json({
            status: 500,
            error: "Internal Server Error."
        })
    }

}

export const VerifyResetPasswordOTP = async (req, res) => {
    try {
        const { email, otp } = req.body

        if (!email || !otp) return res.status(400).json({
            status: 400,
            error: "Invalid Email & OTP!"
        })

        const user = await userModel.findOne({ email })
        if (!user) return res.status(400).json({
            status: 400,
            error: "User not found"
        })

        if (user.otpCode !== otp) {
            return res.status(400).json({
                status: 400,
                error: "Invalid OTP!"
            })
        }

        if (user.otpExpiresAt < Date.now()) {
            return res.status(400).json({
                status: 400,
                error: "OTP Expired!"
            })
        }

        user.otpCode = null
        user.otpExpiresAt = null
        await user.save()

        return res.status(200).json({
            message: "OTP verified successfully. You can now reset your password."
        })
    }
    catch (err) {
        console.error(`Verify Reset Password OTP Error: ${err}`)
        return res.status(500).json({
            status: 500,
            error: "Internal Server Error."
        })
    }
}

console.log("Hello")

export const ResetPassword = async (req, res) => {
    try {
        const { email, newPassword } = req.body
        if (!email || !newPassword) return res.status(400).json({
            status: 400,
            error: "Invalid Email & newPassword!"
        })

        const user = await userModel.findOne({ email })
        if (!user) return res.status(400).json({
            status: 400,
            error: "User not found"
        })

        const newhashedPassword = await bcrypt.hash(newPassword, 12)
        user.password = newhashedPassword
        await user.save()

        return res.status(200).json({
            status: 200,
            message: "Password Reset Successfully"
        })

    }
    catch (err) {
        console.error(`Reset Password OTP Error: ${err}`)
        return res.status(500).json({
            status: 500,
            error: "Internal Server Error."
        })
    }
}

export const UserProfile = async (req, res) => {
    try {
        const user = await userModel
            .findById(req.user._id)
            .select("-password -salt -otpCode -otpExpiresAt -__v");

        if (!user) {
            return res.status(404).json({ status: 404, error: "User not found" });
        }

        const userData = {
            ...user.toObject(),
            profilePicture: user.profilePicture || "https://cdn-icons-png.flaticon.com/512/149/149071.png",
            dateOfBirth: user.dateOfBirth || "",
        };

        res.status(200).json({
            status: 200,
            user: userData,
        });
    } catch (err) {
        console.error("Profile Fetch Error:", err);
        res.status(500).json({ status: 500, error: "Internal Server Error" });
    }
}


export const UpdateUser = async (req, res) => {
    try {

        const { name, email, phoneNumber, dateOfBirth, gender, addresses } = req.body
        const file = req.file

        const user = await userModel.findById(req.user._id).select("-password -salt -otpCode -otpExpiresAt -__v")
        if (!user) return res.status(404).json({ status: 404, error: "User not found" })

        if (file) {
            const result = await cloudinary.uploader.upload(file.path, {
                folder: "users"
            })
            user.profilePicture = result.secure_url
            fs.unlinkSync(file.path)
        }

        if (dateOfBirth && dateOfBirth !== "null") {
            user.dateOfBirth = dateOfBirth
        } else if (dateOfBirth === "null" || dateOfBirth === null) {
            user.dateOfBirth = null
        }

        if (name) user.name = name
        if (email) user.email = email
        if (phoneNumber) user.phoneNumber = phoneNumber
        if (gender) user.gender = gender.toUpperCase()
        if (addresses) user.addresses = addresses
        user.save()

        return res.status(200).json({
            status: 200,
            message: "Profile updated successfully.",
            user
        })

    } catch (err) {
        console.error("Update User Error:", err);
        res.status(500).json({ status: 500, error: "Internal Server Error" });
    }
}

export const getAllCustomers = async (req, res) => {
    try {

        const customers = await userModel.find({ role: "CUSTOMER" })

        return res.status(200).json({
            status: 200,
            customers: customers
        })

    } catch (err) {
        console.error("getAllUsers Error:", err);
        res.status(500).json({ status: 500, error: "Internal Server Error" });
    }
}

export const updateCustomer = async (req, res) => {
    try {

        const { customerId, name, email, phoneNumber, dateOfBirth, gender, isPhoneVerified, isEmailVerified, role, status, addresses } = req.body
        const file = req.file

        const customer = await userModel.findOne({ role: "CUSTOMER", _id: customerId })

        if (!customer) return res.status(400).json({ error: "Customer not found." })

        if (file) {
            const result = await cloudinary.uploader.upload(file.path, {
                folder: "users"
            })
            customer.profilePicture = result.secure_url
            fs.unlinkSync(file.path)
        }

        if (name) customer.name = name
        if (email) customer.email = email
        if (phoneNumber) customer.phoneNumber = phoneNumber
        if (dateOfBirth) customer.dateOfBirth = dateOfBirth
        if (gender) customer.gender = gender
        if (isPhoneVerified) customer.isPhoneVerified = isPhoneVerified
        if (isEmailVerified) customer.isEmailVerified = isEmailVerified
        if (role) customer.role = role
        if (status) customer.status = status
        if (addresses) {
            customer.addresses = addresses
        }
        await customer.save()

        return res.status(200).json({
            status: 200,
            message: "User updated successfully!"
        })

    } catch (err) {
        console.error("updateCustomer Error:", err);
        res.status(500).json({ status: 500, error: "Internal Server Error" });
    }
}