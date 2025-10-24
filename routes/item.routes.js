import e from "express";
import { authenticate, authorizeRoles } from "../middlewares/authMiddleware.js"
import { upload } from "../middlewares/multer.js"
import { createItem, deleteItem, getItems, updateItem } from "../controllers/item.controller.js";

const itemRoutes = e.Router()

itemRoutes.post(
    "/admin/item",
    authenticate,
    authorizeRoles("OWNER"),
    upload.array("images", 5),
    createItem
)

itemRoutes.put(
    "/admin/item/:id",
    authenticate,
    authorizeRoles("OWNER"),
    upload.array("images", 5),
    updateItem
)

itemRoutes.delete(
    "/admin/item/:id",
    authenticate,
    authorizeRoles("OWNER"),
    deleteItem
)

itemRoutes.get(
    "/items",
    getItems
)

export default itemRoutes