import e from "express";
import { authenticate, authorizeRoles } from "../middlewares/authMiddleware.js"
import { upload } from "../middlewares/multer.js"
import { createCategory, deleteCategory, getCategories, updateCategory } from "../controllers/category.controller.js";

const categoryRoutes = e.Router()

categoryRoutes.post(
    "/admin/category",
    authenticate,
    authorizeRoles("OWNER"),
    upload.array("images", 5),
    createCategory
)

categoryRoutes.put(
    "/admin/category/:id",
    authenticate,
    authorizeRoles("OWNER"),
    upload.array("images", 5),
    updateCategory
)

categoryRoutes.delete(
    "/admin/category/:id",
    authenticate,
    authorizeRoles("OWNER"),
    deleteCategory
)

categoryRoutes.get("/category", getCategories)

export default categoryRoutes