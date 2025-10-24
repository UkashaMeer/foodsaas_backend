import e from "express"
import { ForgetPassword, Login, Register, ResendOTP, ResetPassword, VerifyEmail, VerifyResetPasswordOTP } from "../controllers/user.controller.js";

const userRoutes = e.Router();

userRoutes.post("/auth/register/", Register)
userRoutes.post("/auth/verify-email/", VerifyEmail)
userRoutes.post("/auth/login/", Login)
userRoutes.post("/auth/resend-otp/", ResendOTP)
userRoutes.post("/auth/forgot-password/", ForgetPassword)
userRoutes.post("/auth/verify-reset-password-otp/", VerifyResetPasswordOTP)
userRoutes.post("/auth/reset-password/", ResetPassword)


export default userRoutes