import jwt from "jsonwebtoken"
import userModel from "../models/user.model.js"

export const authenticate = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
           return res.status(401).json({
                status: 401,
                error: "No Token Provider"
            })
        }

        const token = authHeader.split(" ")[1]
        const decode = jwt.verify(token, process.env.JWT_SECRET)

        const user = await userModel.findById(decode._id)

        if (!user) {
            return res.status(404).json({ error: "User not found" })
        }

        req.user = user
        next()
    }
    catch (err) {
        console.log(`Auth Middleware Error: ${err}`)
        return res.status(401).json({ error: "Unauthorized" })
    }
}

export const authorizeRoles = (...allowedRoles) => {
    return (req, res, next) => {
        if(!req.user){
            return res.status(401).json({ error: "Unauthorized User" })
        }

        if (!allowedRoles.includes(req.user.role)){
            return res.status(403).json({ error: "Access Denied" })
        }

        next()
    }
}