import cartitemModel from "../models/cartitem.model.js"
import userModel from '../models/user.model.js'
import itemModel from '../models/item.model.js'

export const addToCartItem = async (req, res) => {
    try {
        const { userId, guestId, itemId, selectedAddons, quantity = 1 } = req.body

        if (userId) {
            const user = await userModel.findById(userId)
            if (!user) return res.status(404).json({
                status: 404,
                error: "User not Found"
            })
        }

        const item = await itemModel.findById(itemId);
        if (!item)
            return res.status(404).json({
                status: 404,
                error: "Item not found.",
            });

        const addonArray = Array.isArray(selectedAddons) ? selectedAddons : [];
        const addonTotal =
            addonArray.reduce((sum, cat) => {
                return (
                    sum +
                    (cat.options?.reduce((s, o) => s + (o.price || 0), 0) || 0)
                );
            }, 0);



        const basePrice =
            item.isOnDiscount && item.discountPrice
                ? item.discountPrice
                : item.price;

        const subtotal = (basePrice + addonTotal) * quantity;

        const cartItem = await cartitemModel.create({
            userId,
            guestId,
            itemId,
            selectedAddons,
            quantity,
            subtotal
        })

        const populatedCartItem = await cartItem.populate("itemId");

        return res.status(201).json({
            status: 201,
            message: "Item added to cart successfully.",
            cartItem: populatedCartItem
        })

    } catch (err) {
        console.log(`Add to Cart Item Error` + err)
        res.status(500).json({
            status: 500,
            error: "Internal server error!"
        })
    }
}

export const getAllCartItems = async (req, res) => {
    try {
        const { userId, guestId } = req.body

        const filter = userId ? { userId } : { guestId }

        const cartItems = await cartitemModel.find(filter).populate("itemId").lean()

        if (!cartItems) {
            return res.status(404).json({
                status: 404,
                error: "Cart item not found!"
            })
        }

        return res.status(200).json({
            status: 200,
            message: "Item recieved successfully.",
            count: cartItems.length,
            cartItems
        })

    } catch (err) {
        console.log(`Get All Item Error` + err)
        res.status(500).json({
            status: 500,
            error: "Internal server error!"
        })
    }
}

export const deleteCartItem = async (req, res) => {
    try {

        const { userId, guestId, cartItemId } = req.body

        if (!cartItemId) {
            return res.status(400).json({
                status: 400,
                error: "cartItemId is required",
            });
        }

        const filter = userId ? { userId } : { guestId }

        const deleteFilter = { ...filter, _id: cartItemId }


        const deletedItem = await cartitemModel.findOneAndDelete(deleteFilter)

        if (!deletedItem) {
            return res.status(404).json({
                status: 404,
                error: "Cart item not found or already deleted",
            });
        }

        return res.status(200).json({
            status: 200,
            message: "Item deleted successfully.",
        })

    } catch (err) {
        console.log(`Delete Cart Item Error` + err)
        res.status(500).json({
            status: 500,
            error: "Internal server error!"
        })
    }
}


export const updateCartItem = async (req, res) => {
    try {
        const { userId, guestId, cartItemId, quantity } = req.body

        if (!cartItemId || !quantity) {
            return res.status(400).json({
                status: 400,
                error: "cartItemId is required",
            });
        }

        const filter = userId ? { userId } : { guestId }

        const updateFilter = { ...filter, _id: cartItemId }

        const cartItem = await cartitemModel.findOne(updateFilter).populate("itemId")
        if (!cartItem) {
            return res.status(400).json({
                status: 400,
                error: "Cart item not found",
            });
        }

        const basePrice = cartItem.itemId.isOnDiscount ? cartItem.itemId.discountPrice : cartItem.itemId.price
        const addonTotal = cartItem.selectedAddons
            .flatMap(a => a.options)
            .reduce((sum, opt) => sum + (opt.price || 0), 0)
        const newSubtotal = (basePrice + addonTotal) * quantity
        cartItem.quantity = quantity
        cartItem.subtotal = newSubtotal
        await cartItem.save()

        return res.status(200).json({
            status: 200,
            message: "Item update successfully.",
            cartItem
        })

    } catch (err) {
        console.log(`Delete Cart Item Error` + err)
        res.status(500).json({
            status: 500,
            error: "Internal server error!"
        })
    }
}