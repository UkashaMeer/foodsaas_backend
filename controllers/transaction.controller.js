import transactionModel from "../models/transaction.model.js";

export const getAllTransactions = async (req, res) => {
  try {
    const { page = 1, limit = 20, status, method, userId, startDate, endDate } = req.query;

    // Build filter object
    const filter = {};
    if (status) filter.status = status;
    if (method) filter.method = method;
    if (userId) filter.userId = userId;
    
    // Date filter
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) filter.createdAt.$lte = new Date(endDate);
    }

    const transactions = await transactionModel.find(filter)
      .populate({
        path: 'orderId',
        select: 'orderNumber totalPrice status paymentMethod createdAt',
        populate: {
          path: 'items.itemId',
          select: 'name images'
        }
      })
      .populate('userId', 'fullName email phoneNumber')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await transactionModel.countDocuments(filter);

    // Calculate summary
    const summary = await transactionModel.aggregate([
      { $match: filter },
      {
        $group: {
          _id: null,
          totalAmount: { $sum: "$amount" },
          totalTransactions: { $sum: 1 },
          completedAmount: {
            $sum: {
              $cond: [{ $eq: ["$status", "completed"] }, "$amount", 0]
            }
          },
          pendingAmount: {
            $sum: {
              $cond: [{ $eq: ["$status", "pending"] }, "$amount", 0]
            }
          }
        }
      }
    ]);

    return res.status(200).json({
      status: 200,
      message: "All transactions fetched successfully",
      data: {
        transactions,
        summary: summary[0] || {
          totalAmount: 0,
          totalTransactions: 0,
          completedAmount: 0,
          pendingAmount: 0
        },
        totalPages: Math.ceil(total / limit),
        currentPage: page,
        totalTransactions: total
      }
    });

  } catch (error) {
    console.error('Error fetching all transactions:', error);
    return res.status(500).json({
      status: 500,
      error: "Internal Server Error",
    });
  }
};

// Get single transaction by ID
export const getTransactionById = async (req, res) => {
  try {
    const { id } = req.params;

    const transaction = await transactionModel.findById(id)
      .populate({
        path: 'orderId',
        populate: [
          {
            path: 'items.itemId',
            select: 'name images price isOnDiscount discountPrice'
          },
          {
            path: 'userId',
            select: 'fullName email phoneNumber'
          }
        ]
      })
      .populate('userId', 'fullName email phoneNumber');

    if (!transaction) {
      return res.status(404).json({
        status: 404,
        error: "Transaction not found",
      });
    }

    // Check if user has permission to view this transaction
    if (req.user.role !== 'OWNER' && req.user.role !== 'ADMIN' && transaction.userId._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        status: 403,
        error: "Access denied. You can only view your own transactions.",
      });
    }

    return res.status(200).json({
      status: 200,
      message: "Transaction fetched successfully",
      data: transaction
    });

  } catch (error) {
    console.error('Error fetching transaction:', error);
    return res.status(500).json({
      status: 500,
      error: "Internal Server Error",
    });
  }
};

// Get transaction statistics
export const getTransactionStats = async (req, res) => {
  try {
    const { period = 'month' } = req.query; // day, week, month, year
    
    let dateFilter = {};
    const now = new Date();
    
    switch (period) {
      case 'day':
        dateFilter = {
          $gte: new Date(now.setHours(0, 0, 0, 0)),
          $lte: new Date(now.setHours(23, 59, 59, 999))
        };
        break;
      case 'week':
        const startOfWeek = new Date(now.setDate(now.getDate() - now.getDay()));
        startOfWeek.setHours(0, 0, 0, 0);
        dateFilter = {
          $gte: startOfWeek,
          $lte: new Date()
        };
        break;
      case 'month':
        dateFilter = {
          $gte: new Date(now.getFullYear(), now.getMonth(), 1),
          $lte: new Date()
        };
        break;
      case 'year':
        dateFilter = {
          $gte: new Date(now.getFullYear(), 0, 1),
          $lte: new Date()
        };
        break;
    }

    const stats = await transactionModel.aggregate([
      {
        $match: {
          createdAt: dateFilter,
          status: 'completed'
        }
      },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: "$amount" },
          totalTransactions: { $sum: 1 },
          averageTransaction: { $avg: "$amount" },
          cardTransactions: {
            $sum: { $cond: [{ $eq: ["$method", "card"] }, 1, 0] }
          },
          codTransactions: {
            $sum: { $cond: [{ $eq: ["$method", "cod"] }, 1, 0] }
          }
        }
      }
    ]);

    // Daily revenue for chart
    const dailyRevenue = await transactionModel.aggregate([
      {
        $match: {
          createdAt: dateFilter,
          status: 'completed'
        }
      },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$createdAt" }
          },
          revenue: { $sum: "$amount" },
          transactions: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    return res.status(200).json({
      status: 200,
      message: "Transaction statistics fetched successfully",
      data: {
        summary: stats[0] || {
          totalRevenue: 0,
          totalTransactions: 0,
          averageTransaction: 0,
          cardTransactions: 0,
          codTransactions: 0
        },
        dailyRevenue
      }
    });

  } catch (error) {
    console.error('Error fetching transaction stats:', error);
    return res.status(500).json({
      status: 500,
      error: "Internal Server Error",
    });
  }
};