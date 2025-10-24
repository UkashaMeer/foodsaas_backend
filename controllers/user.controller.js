import bcrypt from "bcrypt"
import jwt from "jsonwebtoken"
import userModel from "../models/user.model.js"
import { sendEmail } from "../utils/email.util.js"
import { otpGenerator } from "../utils/otpGenerator.util.js"
import { createToken } from "../utils/jwt.util.js"

export const Register = async (req, res) => {
    try {
        const { name, email, phoneNumber, password } = req.body

        if (!name || !email || !phoneNumber || !password) return res.status(400).json({
            status: 400,
            error: "Invalid Inputs"
        })

        const {otp, otpExpiresAt} = otpGenerator()
        const hashedPassword = await bcrypt.hash(password, 12)

        const user = await userModel.create({
            name,
            email,
            phoneNumber,
            password: hashedPassword,
            salt: "salty",
            otpCode: otp,
            otpExpiresAt: otpExpiresAt
        })

        await sendEmail(email, "Verify Your Email", `<p>Your verification code is:</p><h2>${otp}</h2>`)


        return res.status(201).json({
            status: 201,
            message: "User Successfully Created",
        })
    } catch (err) {
        console.error("REGISTER ERROR:", err);
        return res.status(500).json({
            status: 500,
            error: "Internal Server Error."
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
        const { email, password } = req.body

        if (!email || !password) {
            return res.status(400).json({
                status: 400,
                error: "Invalid Inputs"
            })
        }

        const user = await userModel.findOne({ email })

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

        const token = createToken(user)

        return res.status(200).json({
            status: 200,
            message: "Login Successfully.",
            token: token,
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

        const {otp, otpExpiresAt} = otpGenerator()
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
        
        const {otp, otpExpiresAt} = otpGenerator()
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
    try{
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