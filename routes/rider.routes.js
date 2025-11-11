import e from "express"
import { authenticate, authorizeRoles } from "../middlewares/authMiddleware.js"
import { createRider, deleteRider, getAllRiders, setRiderAvailablity, updateRider } from "../controllers/rider.controller.js"
const riderRoutes = e.Router()

riderRoutes.post("/create-rider", authenticate, authorizeRoles("OWNER"), createRider)
riderRoutes.get("/get-all-riders", authenticate, authorizeRoles("OWNER"), getAllRiders)
riderRoutes.put("/set-rider-availablity", authenticate, setRiderAvailablity)
riderRoutes.put("/update-rider", authenticate, authorizeRoles("OWNER"), updateRider)
riderRoutes.delete("/delete-rider", authenticate, authorizeRoles("OWNER"), deleteRider)

export default riderRoutes