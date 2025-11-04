import e from "express"
import { authenticate, authorizeRoles } from "../middlewares/authMiddleware.js"
import { createOrder, getAllOrders, getOrderByUserId, updateOrderStatus } from "../controllers/order.controller.js"
const orderRouter = e.Router()

orderRouter.post("/place-order", authenticate, createOrder)
orderRouter.get("/get-order-by-user-id", authenticate, getOrderByUserId)
orderRouter.get("/get-all-orders", authenticate, authorizeRoles("OWNER"), getAllOrders)
orderRouter.put("/update-order-status", authenticate, authorizeRoles("OWNER"), updateOrderStatus)

export default orderRouter