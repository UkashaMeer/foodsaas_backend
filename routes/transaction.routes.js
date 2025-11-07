import e from "express"
import { authenticate, authorizeRoles } from "../middlewares/authMiddleware.js"
import { getAllTransactions, getTransactionById, getTransactionStats } from "../controllers/transaction.controller.js"
const transactionRouter = e.Router()

transactionRouter.get("/transaction/get-all-transactions", authenticate, authorizeRoles("OWNER"), getAllTransactions)
transactionRouter.get("/transaction/get-transaction-by-id", authenticate, authorizeRoles("OWNER"), getTransactionById)
transactionRouter.get("/transaction/stats", authenticate, authorizeRoles("OWNER"), getTransactionStats)

export default transactionRouter