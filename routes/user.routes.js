import e from "express"
import { ForgetPassword, getAllCustomers, Login, Register, ResendOTP, ResetPassword, updateCustomer, UpdateUser, UserProfile, VerifyEmail, VerifyResetPasswordOTP } from "../controllers/user.controller.js";
import { authenticate, authorizeRoles } from "../middlewares/authMiddleware.js";
import { upload } from "../middlewares/multer.js"

const userRoutes = e.Router();

userRoutes.post("/auth/register", Register)
userRoutes.post("/auth/verify-email", VerifyEmail)
userRoutes.post("/auth/login", Login)
userRoutes.post("/auth/resend-otp", ResendOTP)
userRoutes.post("/auth/forgot-password", ForgetPassword)
userRoutes.post("/auth/verify-reset-password-otp", VerifyResetPasswordOTP)
userRoutes.post("/auth/reset-password", ResetPassword)
userRoutes.get("/profile", authenticate, UserProfile)
userRoutes.get("/get-all-users", authenticate, authorizeRoles("OWNER"), getAllCustomers)
userRoutes.put("/profile", authenticate, upload.single("profilePicture"), UpdateUser)
userRoutes.put("/update-customer", authenticate, upload.single("profilePicture"), authorizeRoles("OWNER"), updateCustomer)


export default userRoutes