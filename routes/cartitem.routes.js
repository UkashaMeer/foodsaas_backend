import e from "express";
import { addToCartItem, deleteCartItem, getAllCartItems, updateCartItem } from "../controllers/cartitem.controller.js";

const cartItemRoutes = e.Router()

cartItemRoutes.post("/add-to-cart", addToCartItem)
cartItemRoutes.post("/getAllCartItems", getAllCartItems)
cartItemRoutes.delete("/deleteCartItem", deleteCartItem)
cartItemRoutes.put("/updateCartItem", updateCartItem)

export default cartItemRoutes