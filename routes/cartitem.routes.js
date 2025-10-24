import e from "express";
import { addToCartItem, deleteCartItem, getAllCartItems } from "../controllers/cartitem.controller.js";

const cartItemRoutes = e.Router()

cartItemRoutes.post("/add-to-cart", addToCartItem)
cartItemRoutes.post("/getAllCartItems", getAllCartItems)
cartItemRoutes.delete("/deleteCartItem", deleteCartItem)

export default cartItemRoutes