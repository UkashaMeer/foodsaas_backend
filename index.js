import dotenv from "dotenv"
dotenv.config()
import e from "express";
import cors from "cors"
import { connectMongodb } from "./connection.js";
import userRoutes from "./routes/user.routes.js";
import categoryRoutes from "./routes/category.routes.js";
import itemRoutes from "./routes/item.routes.js";
import cartItemRoutes from "./routes/cartitem.routes.js";
import orderRouter from "./routes/order.routes.js";
import transactionRoutes from "./routes/transaction.routes.js";
import riderRoutes from "./routes/rider.routes.js";

const app = e()
const PORT = 5000

app.use(e.json())

const allowedOrigins = [
  "https://foodsaas-frontend-kx1fewmt4-ukashameers-projects.vercel.app",
  "https://foodsaas-frontend-ley951n04-ukashameers-projects.vercel.app",
  "https://foodsaas-frontend.vercel.app",
  "http://localhost:3000"
];

// Updated CORS configuration
app.use(cors({
    origin: function (origin, callback) {
        // Allow requests with no origin (like mobile apps or curl requests)
        if (!origin) return callback(null, true);
        
        if (allowedOrigins.indexOf(origin) !== -1) {
            callback(null, true);
        } else {
            callback(new Error('Not allowed by CORS'));
        }
    },
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
}))
app.use(e.urlencoded({ extended: true }))

connectMongodb(process.env.MONGODB_URL).then(() => {
    console.log("Mongodb is connected")
})

app.use("/api/user", userRoutes)
app.use("/api", categoryRoutes)
app.use("/api", itemRoutes)
app.use("/api", cartItemRoutes)
app.use("/api", orderRouter)
app.use("/api", transactionRoutes)
app.use("/api", riderRoutes)

app.get("/", (req, res) => {
    res.status(200).json({
        status: "success",
        message: "Hello"
    })
})

app.listen(PORT, () => {
    console.log(`Server Running on ${PORT}`)
})