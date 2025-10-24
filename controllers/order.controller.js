import userModel from "../models/user.model.js"
import itemModel from "../models/item.model.js"
import orderModel from "../models/order.model.js"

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

    // ✅ Check if user exists
    const user = await userModel.findById(userId);
    if (!user) return res.status(404).json({ error: "User not found!" });

    let validatedItems = [];
    let totalOrderAmount = 0;

    // ✅ Validate items and calculate total
    for (const cartItem of items) {
      const dbItem = await itemModel.findById(cartItem.itemId);
      if (!dbItem) {
        return res.status(404).json({
          error: `Item not found with ID: ${cartItem.itemId}`,
        });
      }

      // 🧮 Calculate item price with addons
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

    // ✅ Add delivery fee
    totalOrderAmount += deliveryFee;

    // ✅ Create order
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

    // ✅ Populate items for UI/Admin display
    const populatedOrder = await newOrder.populate("items.itemId");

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