import e from "express"
import { authenticate } from "../middlewares/authMiddleware.js"
import { createOrder } from "../controllers/order.controller.js"
const orderRouter = e.Router()

orderRouter.post("/place-order", authenticate, createOrder)

export default orderRouter