import e from "express"
import { authenticate, authorizeRoles } from "../middlewares/authMiddleware.js"
import { assignOrderToRider, confirmStripePayment, createOrder, createPaymentIntent, getAllOrders, getAllPendingOrders, getOrderByUserId, updateOrderStatus } from "../controllers/order.controller.js"
const orderRouter = e.Router()

orderRouter.post("/place-order", authenticate, createOrder)
orderRouter.post("/create-payment-intent", authenticate, createPaymentIntent)
orderRouter.post("/payment-confirm", authenticate, confirmStripePayment)
orderRouter.put("/update-order-status", authenticate, authorizeRoles("OWNER"), updateOrderStatus)
orderRouter.put("/assign-order-to-rider", authenticate, authorizeRoles("OWNER"), assignOrderToRider)
orderRouter.get("/get-order-by-user-id", authenticate, getOrderByUserId)
orderRouter.get("/get-all-orders", authenticate, authorizeRoles("OWNER"), getAllOrders)
orderRouter.get("/get-all-pending-orders", authenticate, authorizeRoles("OWNER"), getAllPendingOrders)

export default orderRouter