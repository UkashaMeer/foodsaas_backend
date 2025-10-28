import e from "express"
import { authenticate } from "../middlewares/authMiddleware.js"
import { createOrder, getOrderByUserId } from "../controllers/order.controller.js"
const orderRouter = e.Router()

orderRouter.post("/place-order", authenticate, createOrder)
orderRouter.get("/get-order-by-user-id", authenticate, getOrderByUserId)

export default orderRouter