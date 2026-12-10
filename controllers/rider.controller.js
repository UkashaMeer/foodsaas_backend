import bcrypt from "bcryptjs"
import userModel from "../models/user.model.js"
import riderModel from "../models/rider.model.js"
import orderModel from "../models/order.model.js"

export const createRider = async (req, res) => {
    try {

        const { name, email, phoneNumber, password, gender, vehicleType, accountStatus } = req.body

        if (!name || !email || !phoneNumber || !password) {
            return res.status(400).json({ message: "Missing required fields!" })
        }

        const hashedPassword = await bcrypt.hash(password, 12)

        const user = await userModel.create({
            name,
            email,
            phoneNumber,
            password: hashedPassword,
            salt: "salty",
            isEmailVerified: true,
            isPhoneVerified: true,
            role: "RIDER",
            gender,
        })

        const rider = await riderModel.create({
            userId: user?._id,
            vehicleType,
            accountStatus: accountStatus
        })

        res.status(201).json({
            status: 201,
            user,
            rider
        })

    } catch (err) {
        console.error("createRider Error:", err);
        return res.status(500).json({
            status: 500,
            error: "Internal Server Error",
        });
    }
}

export const getAllRiders = async (req, res) => {
    try {

        const orderFields = "status totalPrice orderedAt paymentStatus paymentMethod fullName phoneNumber address city discount items riderId"

        const riders = await riderModel
            .find()
            .populate("userId", "name email phoneNumber dateOfBirth gender isEmailVerified role orderType")
            .populate("currentOrder.orderId", orderFields)
            .populate([
                {
                    path: "assignedOrders",
                    select: orderFields,
                    populate: {
                        path: "items.itemId",
                        select: "name images price discountPrice"
                    }
                },
                {
                    path: "ordersAssignedToday",
                    select: orderFields,
                    populate: {
                        path: "items.itemId",
                        select: "name images price discountPrice"
                    }
                },
                {
                    path: "ordersCompletedToday",
                    select: orderFields,
                    populate: {
                        path: "items.itemId",
                        select: "name images price discountPrice"
                    }
                },
            ])
            .sort({ createdAt: -1 })
            .lean();

        return res.status(200).json({
            status: 200,
            riders,
        })

    } catch (err) {
        console.error("getAllRiders Error:", err);
        return res.status(500).json({
            status: 500,
            error: "Internal Server Error",
        });
    }
}

export const setRiderAvailablity = async (req, res) => {
    try {
        const { riderId, status } = req.body;

        const rider = await riderModel.findById(riderId);
        if (!rider) {
            return res.status(404).json({
                status: 404,
                error: "Rider not found"
            });
        }

        if (Array.isArray(rider.currentOrder) || 
            (rider.currentOrder && !rider.currentOrder.orderId)) {
            rider.currentOrder = undefined;
        }

        rider.status = status;
        rider.lastActiveAt = new Date();
        
        await rider.save();

        return res.status(200).json({
            status: 200,
            message: `Rider is now ${status.toLowerCase()}`,
            rider: {
                status: rider.status,
                lastActiveAt: rider.lastActiveAt
            }
        });

    } catch (err) {
        console.error("setRiderAvailablity Error:", err);
        return res.status(500).json({
            status: 500,
            error: "Internal Server Error",
        });
    }
}

export const updateRider = async (req, res) => {

    try {

        const { riderId, fullName, email, phoneNumber, password, currentLocation, gender, vehicleType, status, accountStatus } = req.body

        if (!riderId) return res.status(400).json({ message: "Rider Id is missing!" })

        const rider = await riderModel.findById(riderId).populate("userId")

        if (!rider) return res.status(400).json({ message: "Rider not found!" })
        if (!rider.userId) return res.status(400).json({ message: "User not found for this rider!" })

        // User updates
        const userUpdates = {}
        if (fullName) userUpdates.name = fullName
        if (email) userUpdates.email = email
        if (phoneNumber) userUpdates.phoneNumber = phoneNumber
        if (gender) userUpdates.gender = gender

        if (password) {
            const hashedPassword = await bcrypt.hash(password, 12)
            userUpdates.password = hashedPassword
        }

        console.log(userUpdates)

        if (Object.keys(userUpdates).length > 0) {
            await userModel.findByIdAndUpdate(rider.userId._id, userUpdates)
        }

        const riderUpdates = {}
        if (vehicleType) riderUpdates.vehicleType = vehicleType
        if (status) riderUpdates.status = status
        if (accountStatus) riderUpdates.accountStatus = accountStatus

        if (currentLocation) {
            riderUpdates.currentLocation = {
                address: currentLocation.address || rider.currentLocation?.address,
                longitude: currentLocation.longitude || rider.currentLocation?.longitude,
                latitude: currentLocation.latitude || rider.currentLocation?.latitude,
                lastUpdated: new Date()
            }
        }

        if (Object.keys(riderUpdates).length > 0) {
            await riderModel.findByIdAndUpdate(riderId, riderUpdates)
        }


        return res.status(200).json({
            status: 200,
            message: `Status updated successfully.`
        })


    } catch (err) {
        console.error("updateRider Error:", err);
        return res.status(500).json({
            status: 500,
            error: "Internal Server Error",
        });
    }


}


export const deleteRider = async (req, res) => {
    try {
        const { riderId } = req.body;

        if (!riderId) {
            return res.status(400).json({ error: "Rider id is missing!" });
        }

        // Find the rider first
        const rider = await riderModel.findById(riderId);

        if (!rider) {
            return res.status(404).json({ error: "Rider not found!" });
        }

        // Delete linked user if exists
        if (rider.userId) {
            await userModel.findByIdAndDelete(rider.userId);
        }

        // Delete rider itself
        await riderModel.findByIdAndDelete(riderId);

        return res.status(200).json({
            status: 200,
            message: "Rider and linked user deleted successfully.",
        });
    } catch (err) {
        console.error("deleteRider Error:", err);
        return res.status(500).json({
            status: 500,
            error: "Internal Server Error",
        });
    }
};


export const getRiderByUserId = async (req, res) => {
    try {
        const { userId } = req.params

        if (!userId) {
            return res.status(400).json({ message: "User ID is required!" })
        }

        const rider = await riderModel
            .findOne({ userId })
            .populate("userId", "name email phoneNumber profilePicture gender")
            .populate("currentOrder.orderId")
            .populate({
                path: "assignedOrders",
                populate: {
                    path: "items.itemId",
                    select: "name images price"
                }
            })
            .populate({
                path: "ordersCompletedToday",
                populate: {
                    path: "items.itemId",
                    select: "name images price"
                }
            })
            .lean()

        if (!rider) {
            return res.status(404).json({ message: "Rider not found!" })
        }

        return res.status(200).json({
            status: 200,
            rider
        })

    } catch (err) {
        console.error("getRiderByUserId Error:", err)
        return res.status(500).json({
            status: 500,
            error: "Internal Server Error",
        })
    }
}

// Get rider's assigned orders
export const getRiderAssignedOrders = async (req, res) => {
    try {
        const { riderId } = req.params

        if (!riderId) {
            return res.status(400).json({ message: "Rider ID is required!" })
        }

        const rider = await riderModel
            .findById(riderId)
            .populate({
                path: "assignedOrders",
                populate: [
                    {
                        path: "items.itemId",
                        select: "name images price"
                    },
                    {
                        path: "userId",
                        select: "name phoneNumber"
                    }
                ]
            })
            .select("assignedOrders")

        if (!rider) {
            return res.status(404).json({ message: "Rider not found!" })
        }

        return res.status(200).json({
            status: 200,
            assignedOrders: rider.assignedOrders || []
        })

    } catch (err) {
        console.error("getRiderAssignedOrders Error:", err)
        return res.status(500).json({
            status: 500,
            error: "Internal Server Error",
        })
    }
}
export const getRiderOrdersCompletedToday = async (req, res) => {
    try {
        const { riderId } = req.params

        if (!riderId) {
            return res.status(400).json({ message: "Rider ID is required!" })
        }

        const rider = await riderModel
            .findById(riderId)
            .populate({
                path: "ordersCompletedToday",
                populate: [
                    {
                        path: "items.itemId",
                        select: "name images price"
                    },
                    {
                        path: "userId",
                        select: "name phoneNumber"
                    }
                ]
            })
            .select("ordersCompletedToday")

        if (!rider) {
            return res.status(404).json({ message: "Rider not found!" })
        }

        return res.status(200).json({
            status: 200,
            ordersCompletedToday: rider.ordersCompletedToday || []
        })

    } catch (err) {
        console.error("getRiderOrdersCompletedToday Error:", err)
        return res.status(500).json({
            status: 500,
            error: "Internal Server Error",
        })
    }
}

export const getRiderOrderHistory = async (req, res) => {
    try {
        const { riderId } = req.params
        const { period = "all" } = req.query

        console.log("🔍 Searching for Rider ID:", riderId)

        if (!riderId) {
            return res.status(400).json({ message: "Rider ID is required!" })
        }

        // ✅ Pehle check karo konsi rider IDs actually exist karti hain
        const allRidersInOrders = await orderModel.distinct("riderId", {
            riderId: { $exists: true, $ne: null }
        })
        console.log("🚴 All rider IDs in database:", allRidersInOrders)

        // ✅ Check if your riderId exists
        const riderExists = allRidersInOrders.some(id => id.toString() === riderId)
        console.log("✅ Does requested riderId exist?", riderExists)

        let dateFilter = {}
        const now = new Date()

        if (period === "today") {
            const startOfDay = new Date(now.setHours(0, 0, 0, 0))
            dateFilter = { deliveredAt: { $gte: startOfDay } }
        } else if (period === "week") {
            const startOfWeek = new Date(now.setDate(now.getDate() - 7))
            dateFilter = { deliveredAt: { $gte: startOfWeek } }
        } else if (period === "month") {
            const startOfMonth = new Date(now.setMonth(now.getMonth() - 1))
            dateFilter = { deliveredAt: { $gte: startOfMonth } }
        }

        const orders = await orderModel
            .find({
                riderId: riderId, // Yahan tumhara searched riderId aa raha hai
                status: "DELIVERED",
                ...dateFilter
            })
            .populate("items.itemId", "name images price")
            .populate("userId", "name phoneNumber")
            .populate("riderId", "name phoneNumber") // Rider details bhi lelo
            .sort({ deliveredAt: -1 })
            .lean()

        console.log("✅ Final orders found:", orders.length)

        const totalEarnings = orders.reduce((sum, order) => {
            const deliveryEarning = order.deliveryCharges || Math.round(order.totalPrice * 0.2)
            return sum + deliveryEarning
        }, 0)

        return res.status(200).json({
            status: 200,
            orders,
            totalEarnings,
            totalOrders: orders.length,
            debug: {
                searchedRiderId: riderId,
                availableRiderIds: allRidersInOrders,
                riderExists: riderExists
            }
        })

    } catch (err) {
        console.error("getRiderOrderHistory Error:", err)
        return res.status(500).json({
            status: 500,
            error: "Internal Server Error",
        })
    }
}

// Rider accepts an order
export const acceptOrder = async (req, res) => {
    try {
        const { riderId, orderId } = req.body

        if (!riderId || !orderId) {
            return res.status(400).json({ message: "Rider ID and Order ID are required!" })
        }

        const rider = await riderModel.findById(riderId)
        const order = await orderModel.findById(orderId)

        if (!rider) {
            return res.status(404).json({ message: "Rider not found!" })
        }

        if (!order) {
            return res.status(404).json({ message: "Order not found!" })
        }

        if (rider.status !== "ONLINE") {
            return res.status(400).json({ message: "Rider must be online to accept orders!" })
        }

        if (rider.currentOrder && rider.currentOrder.orderId) {
            return res.status(400).json({ message: "Rider already has an active order!" })
        }

        // Update rider
        rider.currentOrder = {
            orderId: orderId,
            status: "ACCEPTED",
            assignedAt: new Date()
        }
        rider.status = "BUSY"
        await rider.save()

        // Update order
        order.status = "ACCEPTED"
        order.riderId = riderId
        await order.save()

        return res.status(200).json({
            status: 200,
            message: "Order accepted successfully!"
        })

    } catch (err) {
        console.error("acceptOrder Error:", err)
        return res.status(500).json({
            status: 500,
            error: "Internal Server Error",
        })
    }
}

export const updateOrderStatusByRider = async (req, res) => {
    try {
        const { riderId, orderId, status } = req.body;

        if (!riderId || !orderId || !status) {
            return res.status(400).json({ message: "All fields are required!" });
        }

        const rider = await riderModel.findById(riderId);
        const order = await orderModel.findById(orderId);

        if (!rider) return res.status(404).json({ message: "Rider not found!" });
        if (!order) return res.status(404).json({ message: "Order not found!" });

        if (order.riderId.toString() !== riderId) {
            return res.status(403).json({ message: "This order is not assigned to you!" });
        }

        // Update order timestamps & status
        if (status === "PICKED_BY_RIDER") {
            order.status = "PICKED_BY_RIDER";
            order.pickedUpAt = new Date();
        }

        if (status === "ON_THE_WAY") {
            order.status = "ON_THE_WAY";
            order.onTheWayAt = new Date();
        }

        if (status === "DELIVERED") {
            order.status = "DELIVERED";
            order.deliveredAt = new Date();
            order.paymentStatus = "PAID";

            // Update rider stats
            rider.deliveryStats.completedOrders += 1;
            rider.ordersCompletedToday.push(orderId);

            // Clear current order
            rider.currentOrder = null;
            rider.status = "ONLINE";

            // Remove from assigned list
            rider.assignedOrders = rider.assignedOrders.filter(
                o => o.toString() !== orderId
            );
        }

        await order.save();
        await rider.save();

        return res.status(200).json({
            status: 200,
            message: `Order status updated to ${status}`
        });

    } catch (err) {
        console.error("updateOrderStatusByRider Error:", err);
        return res.status(500).json({
            status: 500,
            error: "Internal Server Error",
        });
    }
};


// Update rider's current location
export const updateRiderLocation = async (req, res) => {
    try {
        const { riderId, latitude, longitude, address } = req.body

        if (!riderId || !latitude || !longitude) {
            return res.status(400).json({ message: "Rider ID and coordinates are required!" })
        }

        const rider = await riderModel.findById(riderId)

        if (!rider) {
            return res.status(404).json({ message: "Rider not found!" })
        }

        rider.currentLocation = {
            latitude: parseFloat(latitude),
            longitude: parseFloat(longitude),
            address: address || rider.currentLocation?.address,
            lastUpdated: new Date()
        }

        rider.lastActiveAt = new Date()
        await rider.save()

        return res.status(200).json({
            status: 200,
            message: "Location updated successfully"
        })

    } catch (err) {
        console.error("updateRiderLocation Error:", err)
        return res.status(500).json({
            status: 500,
            error: "Internal Server Error",
        })
    }
}

// Get available orders for rider
export const getAvailableOrders = async (req, res) => {
    try {
        const { riderId } = req.params

        if (!riderId) {
            return res.status(400).json({ message: "Rider ID is required!" })
        }

        const rider = await riderModel.findById(riderId)
        if (!rider) {
            return res.status(404).json({ message: "Rider not found!" })
        }

        if (rider.status !== "ONLINE") {
            return res.status(400).json({ message: "Rider must be online to see available orders!" })
        }

        // Find orders that are ready for delivery and not assigned to any rider
        const availableOrders = await orderModel
            .find({
                status: { $in: ["ACCEPTED", "PREPARING"] },
                riderId: { $exists: false }
            })
            .populate("items.itemId", "name images price")
            .populate("userId", "name phoneNumber address")
            .sort({ createdAt: -1 })
            .lean()

        return res.status(200).json({
            status: 200,
            availableOrders
        })

    } catch (err) {
        console.error("getAvailableOrders Error:", err)
        return res.status(500).json({
            status: 500,
            error: "Internal Server Error",
        })
    }
}

// Get rider dashboard stats
export const getRiderDashboardStats = async (req, res) => {
    try {
        const { riderId } = req.params

        if (!riderId) {
            return res.status(400).json({ message: "Rider ID is required!" })
        }

        const rider = await riderModel.findById(riderId)
        if (!rider) {
            return res.status(404).json({ message: "Rider not found!" })
        }

        // Today's stats
        const today = new Date()
        today.setHours(0, 0, 0, 0)

        const todayOrders = await orderModel.find({
            riderId,
            deliveredAt: { $gte: today },
            status: "DELIVERED"
        })

        const todayEarnings = todayOrders.reduce((sum, order) => {
            const deliveryEarning = order.deliveryCharges || Math.round(order.totalPrice * 0.2)
            return sum + deliveryEarning
        }, 0)

        // Weekly stats
        const weekStart = new Date(today)
        weekStart.setDate(today.getDate() - 7)

        const weekOrders = await orderModel.find({
            riderId,
            deliveredAt: { $gte: weekStart },
            status: "DELIVERED"
        })

        const weekEarnings = weekOrders.reduce((sum, order) => {
            const deliveryEarning = order.deliveryCharges || Math.round(order.totalPrice * 0.2)
            return sum + deliveryEarning
        }, 0)

        const stats = {
            today: {
                orders: todayOrders.length,
                earnings: todayEarnings
            },
            week: {
                orders: weekOrders.length,
                earnings: weekEarnings
            },
            overall: {
                totalOrders: rider.deliveryStats.totalOrders,
                completedOrders: rider.deliveryStats.completedOrders,
                cancelledOrders: rider.deliveryStats.cancelledOrders
            },
            currentStatus: rider.status,
            vehicleType: rider.vehicleType
        }

        return res.status(200).json({
            status: 200,
            stats
        })

    } catch (err) {
        console.error("getRiderDashboardStats Error:", err)
        return res.status(500).json({
            status: 500,
            error: "Internal Server Error",
        })
    }
}

export const getOnlineRiders = async (req, res) => {
    try {
        
        const onlineRiders = await riderModel.find({ status: "ONLINE" }).populate("userId", "name email phoneNumber")

        return res.status(200).json({
            status: 200,
            riders: onlineRiders.length > 0 ? onlineRiders : []
        })

    } catch (err) {
        console.error("getRiderDashboardStats Error:", err)
        return res.status(500).json({
            status: 500,
            error: "Internal Server Error",
        })
    }
}