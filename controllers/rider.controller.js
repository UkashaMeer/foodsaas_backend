import bcrypt from "bcrypt"
import userModel from "../models/user.model.js"
import riderModel from "../models/rider.model.js"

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

        const { riderId, status } = req.body

        if (!riderId || !status) return res.status(400).json({ message: "Required fields are missing!" })

        const rider = await riderModel.findById(riderId)

        if (!rider) return res.status(400).json({ message: "Rider not found!" })

        if (status === "ONLINE") rider.status = "ONLINE"
        if (status === "OFFLINE") rider.status = "OFFLINE"
        if (status === "BUSY") rider.status = "BUSY"

        await rider.save()

        return res.status(200).json({
            status: 200,
            message: `Status changed successfull to ${rider.status}`
        })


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
