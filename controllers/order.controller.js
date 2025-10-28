import userModel from "../models/user.model.js"
import itemModel from "../models/item.model.js"
import orderModel from "../models/order.model.js"
import cartitemModel from "../models/cartitem.model.js";

export const createOrder = async (req, res) => {
  try {
    const {
      fullName,
      phoneNumber,
      email,
      address,
      city,
      instructions,
      userId,
      items,
      paymentMethod,
      deliveryFee
    } = req.body;

    if (
      !fullName ||
      !phoneNumber ||
      !email ||
      !address ||
      !city ||
      !userId ||
      !items?.length ||
      !paymentMethod ||
      !deliveryFee
    ) {
      return res.status(400).json({ error: "Fill all required fields!" });
    }

    const user = await userModel.findById(userId);
    if (!user) return res.status(404).json({ error: "User not found!" });

    let validatedItems = [];
    let totalOrderAmount = 0;

    for (const cartItem of items) {
      const dbItem = await itemModel.findById(cartItem.itemId);
      if (!dbItem) {
        return res.status(404).json({
          error: `Item not found with ID: ${cartItem.itemId}`,
        });
      }

      const basePrice = dbItem.isOnDiscount
        ? dbItem.discountPrice
        : dbItem.price;

      let addonsTotal = 0;
      if (cartItem.selectedAddons?.length) {
        for (const addonCategory of cartItem.selectedAddons) {
          for (const opt of addonCategory.options || []) {
            addonsTotal += opt.price || 0;
          }
        }
      }

      const itemSubtotal =
        (basePrice + addonsTotal) * (cartItem.quantity || 1);

      totalOrderAmount += itemSubtotal;

      validatedItems.push({
        itemId: dbItem._id,
        quantity: cartItem.quantity || 1,
        selectedAddons: cartItem.selectedAddons || [],
        subtotal: itemSubtotal
      });
    }

    totalOrderAmount += deliveryFee;

    const orderNumber = "ORD-" + Date.now();
    const newOrder = await orderModel.create({
      orderNumber,
      userId,
      items: validatedItems,
      fullName,
      phoneNumber,
      email,
      address,
      city,
      paymentMethod,
      totalPrice: totalOrderAmount,
      deliveryCharges: deliveryFee,
      instructions
    });

    const populatedOrder = await newOrder.populate("items.itemId");
    await cartitemModel.deleteMany({ userId })

    return res.status(201).json({
      status: 201,
      message: "Order created successfully!",
      order: populatedOrder,
    });

  } catch (err) {
    console.error("Create Order Error:", err);
    return res.status(500).json({
      status: 500,
      error: "Internal Server Error",
    });
  }
};


export const getOrderByUserId = async (req, res) => {
  try {

    const userId = req.user._id

    const orders = await orderModel.find({ userId }).populate("items.itemId").sort({ createdAt: -1 })

    return res.status(200).json({
      status: 200,
      message: orders.length > 0
        ? "User orders fetched successfully."
        : "No orders found for this user.",
      count: orders.length,
      orders: orders
    })


  } catch (err) {
    console.error("Get Order By User ID Error:", err);
    return res.status(500).json({
      status: 500,
      error: "Internal Server Error",
    });
  }
}