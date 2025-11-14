import e from "express"
import { authenticate, authorizeRoles } from "../middlewares/authMiddleware.js"
import { acceptOrder, createRider, deleteRider, getAllRiders, getAvailableOrders, getOnlineRiders, getRiderAssignedOrders, getRiderByUserId, getRiderDashboardStats, getRiderOrderHistory, getRiderOrdersCompletedToday, setRiderAvailablity, updateOrderStatusByRider, updateRider, updateRiderLocation } from "../controllers/rider.controller.js"
const riderRoutes = e.Router()

// Admin routes
riderRoutes.post("/create-rider", authenticate, authorizeRoles("OWNER"), createRider)
riderRoutes.get("/get-all-riders", authenticate, authorizeRoles("OWNER"), getAllRiders)
riderRoutes.get("/get-online-riders", authenticate, authorizeRoles("OWNER"), getOnlineRiders)
riderRoutes.put("/riders/set-availability", authenticate, setRiderAvailablity)
riderRoutes.put("/update-rider", authenticate, authorizeRoles("OWNER"), updateRider)
riderRoutes.delete("/delete-rider", authenticate, authorizeRoles("OWNER"), deleteRider)

// Rider routes
riderRoutes.get("/riders/rider-by-user/:userId", authenticate, authorizeRoles("RIDER"), getRiderByUserId)
riderRoutes.get("/riders/assigned-orders/:riderId", authenticate, authorizeRoles("RIDER"), getRiderAssignedOrders)
riderRoutes.get("/riders/orders-completed-today/:riderId", authenticate, authorizeRoles("RIDER"), getRiderOrdersCompletedToday)
riderRoutes.get("/riders/order-history/:riderId", authenticate, authorizeRoles("RIDER"), getRiderOrderHistory)
riderRoutes.post("/riders/accept-order", authenticate, authorizeRoles("RIDER"), acceptOrder)
riderRoutes.put("/riders/update-order-status", authenticate, authorizeRoles("RIDER"), updateOrderStatusByRider)
riderRoutes.put("/riders/update-location", authenticate, authorizeRoles("RIDER"), updateRiderLocation)
riderRoutes.get("/riders/available-orders/:riderId", authenticate, authorizeRoles("RIDER"), getAvailableOrders)
riderRoutes.get("/riders/dashboard-stats/:riderId", authenticate, authorizeRoles("RIDER"), getRiderDashboardStats)

export default riderRoutes