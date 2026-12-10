import dotenv from "dotenv";
dotenv.config();
import Stripe from "stripe";
import userModel from "../models/user.model.js"
import itemModel from "../models/item.model.js"
import orderModel from "../models/order.model.js"
import cartitemModel from "../models/cartitem.model.js";
import transactionModel from "../models/transaction.model.js";
import riderModel from "../models/rider.model.js";

const getStripe = () => {
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error("STRIPE_SECRET_KEY is not set")
  }
  return new Stripe(process.env.STRIPE_SECRET_KEY)
}

export const createPaymentIntent = async (req, res) => {
  try {
    const { amount, currency = 'pkr' } = req.body;

    // Create a PaymentIntent with the order amount and currency
    const paymentIntent = await getStripe().paymentIntents.create({
      amount: Math.round(amount * 100), // Stripe expects amount in cents/pence
      currency: currency,
      automatic_payment_methods: {
        enabled: true,
      },
    });

    res.status(200).json({
      clientSecret: paymentIntent.client_secret,
    });
  } catch (error) {
    console.error('Error creating PaymentIntent:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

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


    if (paymentMethod === 'card') {
      // Convert PKR to USD (approximate rate - use a live API for production)
      const exchangeRate = 0.0036; // 1 PKR = 0.0036 USD
      const amountInUSD = totalOrderAmount * exchangeRate;

      const paymentIntent = await getStripe().paymentIntents.create({
        amount: Math.round(amountInUSD * 100), // Convert to cents
        currency: 'usd',
        payment_method_types: ['card'],
        metadata: {
          userId: userId.toString(),
          orderNumber: orderNumber,
          originalAmountPKR: totalOrderAmount,
          exchangeRate: exchangeRate
        }
      });

      const transaction = await transactionModel.create({
        orderId: null,
        userId,
        amount: totalOrderAmount,
        currency: "PKR",
        method: "card",
        status: "pending",
        stripePaymentIntentId: paymentIntent.id,
        gatewayFee: 0,
        netAmount: totalOrderAmount,
        description: `Payment for order ${orderNumber}`
      });

      // Create the order with PENDING payment status and stripePaymentIntentId
      const newOrder = await orderModel.create({
        orderNumber,
        userId,
        items: validatedItems,
        fullName,
        phoneNumber,
        email,
        address,
        city: city,
        paymentMethod,
        totalPrice: totalOrderAmount,
        deliveryCharges: deliveryFee,
        instructions,
        stripePaymentIntentId: paymentIntent.id,
        paymentStatus: 'PENDING',
        exchangeRate: exchangeRate,
        originalCurrency: 'PKR',
        chargedAmountUSD: amountInUSD,
        transactionId: transaction._id
      });

      await transactionModel.findByIdAndUpdate(transaction._id, {
        orderId: newOrder._id
      });

      const populatedOrder = await newOrder.populate("items.itemId");

      return res.status(201).json({
        status: 201,
        message: "Order created successfully!",
        order: populatedOrder,
        clientSecret: paymentIntent.client_secret
      });
    } else {

      const transaction = await transactionModel.create({
        orderId: null,
        userId,
        amount: totalOrderAmount,
        currency: "PKR",
        method: "cod",
        status: "completed",
        description: `COD payment for order ${orderNumber}`,
        paidAt: new Date()
      });

      const newOrder = await orderModel.create({
        orderNumber,
        userId,
        items: validatedItems,
        fullName,
        phoneNumber,
        email,
        address,
        city: city,
        paymentMethod,
        totalPrice: totalOrderAmount,
        deliveryCharges: deliveryFee,
        instructions,
        transactionId: transaction._id
      });

      await transactionModel.findByIdAndUpdate(transaction._id, {
        orderId: newOrder._id
      });

      const populatedOrder = await newOrder.populate("items.itemId");
      await cartitemModel.deleteMany({ userId })

      return res.status(201).json({
        status: 201,
        message: "Order created successfully!",
        order: populatedOrder,
      });
    }
  } catch (err) {
    console.error("Create Order Error:", err);
    return res.status(500).json({
      status: 500,
      error: "Internal Server Error",
    });
  }
};

export const confirmStripePayment = async (req, res) => {
  try {
    const { orderId, paymentIntentId } = req.body;

    // Find the order
    const order = await orderModel.findById(orderId);
    if (!order) {
      return res.status(404).json({
        status: 404,
        error: "Order not found",
      });
    }

    // Retrieve payment intent from Stripe
    const paymentIntent = await getStripe().paymentIntents.retrieve(paymentIntentId);

    if (paymentIntent.status === 'succeeded') {
      // Update transaction status
      await transactionModel.findOneAndUpdate(
        { stripePaymentIntentId: paymentIntentId },
        {
          status: "completed",
          paidAt: new Date(),
          stripePaymentMethod: paymentIntent.payment_method,
          gatewayFee: paymentIntent.application_fee_amount ? paymentIntent.application_fee_amount / 100 : 0,
          netAmount: order.totalPrice // Adjust if you have gateway fees
        }
      );

      // Update order status
      const updatedOrder = await orderModel.findByIdAndUpdate(
        orderId,
        {
          paymentStatus: 'PAID',
        },
        { new: true }
      ).populate("items.itemId");

      // Clear user's cart
      await cartitemModel.deleteMany({ userId: order.userId });

      return res.status(200).json({
        status: 200,
        message: "Payment confirmed successfully!",
        order: updatedOrder,
      });
    } else {
      // Update transaction as failed
      await transactionModel.findOneAndUpdate(
        { stripePaymentIntentId: paymentIntentId },
        {
          status: "failed",
          failedAt: new Date()
        }
      );

      return res.status(400).json({
        status: 400,
        error: `Payment not successful. Current status: ${paymentIntent.status}`,
      });
    }
  } catch (error) {
    console.error('Error confirming payment:', error);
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


export const getAllOrders = async (req, res) => {
  try {

    const orders = await orderModel
      .find()
      .populate({
        path: "items.itemId",
        select: "name details price discountPrice isOnDiscount isAvailable preparationTime images addons categoryId",
        populate: {
          path: "categoryId",
          select: "name slug",
        },
      })
      .populate("userId", "name email phoneNumber dateOfBirth gender isEmailVerified role orderType")
      .populate("riderId", "name phoneNumber vehicleNumber")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      status: 200,
      message: orders.length > 0
        ? "All orders fetched successfully."
        : "No orders found.",
      count: orders.length,
      orders: orders
    })

  } catch (err) {
    console.error("getAllOrders Error:", err);
    return res.status(500).json({
      status: 500,
      error: "Internal Server Error",
    });
  }
}


export const updateOrderStatus = async (req, res) => {
  try {

    const { orderId, status } = req.body

    const orderToUpdate = await orderModel.findById(orderId)

    if (!orderToUpdate) return res.status(404).json({ error: "Order not found!" });


    if (status === "ACCEPTED") orderToUpdate.status = status
    if (status === "CANCELLED") orderToUpdate.status = status
    if (status === "PICKED_BY_RIDER") orderToUpdate.status = status
    if (status === "ON_THE_WAY") orderToUpdate.status = status
    if (status === "DELIVERED") orderToUpdate.status = status

    orderToUpdate.save()

    return res.status(200).json({
      status: 200,
      message: "Order Status Updated Successfully!"
    })


  } catch (err) {
    console.error("updateOrderStatus Error:", err);
    return res.status(500).json({
      status: 500,
      error: "Internal Server Error",
    });
  }
}

export const getAllPendingOrders = async (req, res) => {
  try {

    const pendingOrders = await orderModel.find({
      status: { $in: ["PENDING", "ACCEPTED", "PREPARING"] }
    })

    return res.status(200).json({
      status: 200,
      pendingOrders
    })

  } catch (err) {
    console.error("getAllPendingOrders Error:", err);
    return res.status(500).json({
      status: 500,
      error: "Internal Server Error",
    });
  }
}


export const assignOrderToRider = async (req, res) => {
  try {
    const { riderId, orderId, deliveryInstructions } = req.body

    if (!riderId || !orderId) {
      return res.status(400).json({ message: "Rider id and order id required!" })
    }

    const rider = await riderModel.findById(riderId)
    const order = await orderModel.findById(orderId)

    if (!rider) {
      return res.status(400).json({ message: "Rider not found" })
    }

    if (rider.status === "OFFLINE") {
      return res.status(400).json({ message: "Rider is currently offline." })
    }

    order.riderId = riderId
    order.onTheWayAt = new Date()
    await order.save()

    rider.currentOrder = {
      orderId: orderId,
      status: "ASSIGNED",
      assignedAt: new Date(),
      deliveryInstruction: deliveryInstructions || "",
      estimatedDeliveryTime: new Date(Date.now() + 30 * 60 * 1000) 
    }
    
    rider.status = "BUSY"
    rider.lastActiveAt = new Date()
    
    if (!rider.deliveryStats) {
      rider.deliveryStats = {
        totalOrders: 0,
        completedOrders: 0,
        cancelledOrders: 0,
        totalEarnings: 0
      }
    }
    rider.deliveryStats.totalOrders += 1
    
    if (!rider.assignedOrders) {
      rider.assignedOrders = []
    }
    rider.assignedOrders.push(orderId)
    
    if (!rider.ordersAssignedToday) {
      rider.ordersAssignedToday = []
    }
    
    const isAlreadyAssignedToday = rider.ordersAssignedToday.some(assignedOrderId => 
      assignedOrderId.toString() === orderId.toString()
    )
    
    if (!isAlreadyAssignedToday) {
      rider.ordersAssignedToday.push(orderId)
    }
    
    await rider.save()

    return res.status(200).json({
      status: 200,
      message: "Order Assigned To Rider Successfully.",
      data: {
        orderId: orderId,
        riderId: riderId,
        assignedAt: new Date()
      }
    })

  } catch (err) {
    console.error("❌ assignOrderToRider Error:", err);
    return res.status(500).json({
      status: 500,
      error: "Internal Server Error",
      message: err.message
    });
  }
}