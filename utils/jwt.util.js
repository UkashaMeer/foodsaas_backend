import jwt from "jsonwebtoken"

export const createToken = (user) => {
    const payload = {
        _id: user._id,
        name: user.name,
        email: user.email,
        phoneNumber: user.phoneNumber,
        role: user.role,
        createdAt: user.createdAt
    }

    return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: "7d" })
}