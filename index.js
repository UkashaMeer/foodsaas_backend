import "./boot.js"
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
const configuredPort = Number(process.env.PORT) || 5000
const listenPorts = [...new Set([5000, configuredPort].filter((port) => Number.isFinite(port) && port > 0))]

app.use(e.json())

const extraOrigins = (process.env.FRONTEND_ORIGIN || "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean)

const allowedOrigins = [
    "https://foodsaas-frontend-kx1fewmt4-ukashameers-projects.vercel.app",
    "https://foodsaas-frontend-ley951n04-ukashameers-projects.vercel.app",
    "https://foodsaas-frontend.vercel.app",
    "http://localhost:3000",
    ...extraOrigins,
]

const isAllowedOrigin = (origin) => {
    if (!origin) return true
    if (allowedOrigins.includes(origin)) return true
    try {
        const url = new URL(origin)
        return (
            url.protocol === "https:" &&
            url.hostname.endsWith(".vercel.app") &&
            url.hostname.includes("foodsaas-frontend")
        )
    } catch {
        return false
    }
}

app.use(cors({
    origin: function (origin, callback) {
        // Reflect allowed origins. Unknown origins get no CORS headers
        // instead of a thrown error, so preflight never becomes a 500.
        if (isAllowedOrigin(origin)) {
            callback(null, true)
        } else {
            callback(null, false)
        }
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "Accept"],
    credentials: true,
    optionsSuccessStatus: 204,
}))
app.options(/.*/, cors())
app.use(e.urlencoded({ extended: true }))

connectMongodb(process.env.MONGODB_URL)
    .then(() => {
        console.log("Mongodb is connected")
    })
    .catch((err) => {
        console.error("Mongodb connection failed:", err?.message || err)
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

app.get("/health", (req, res) => {
    res.status(200).json({
        status: "ok",
        ports: listenPorts
    })
})

for (const port of listenPorts) {
    app.listen(port, "0.0.0.0", () => {
        console.log(`Server Running on 0.0.0.0:${port}`)
    }).on("error", (err) => {
        console.error(`Listen error on ${port}:`, err?.message || err)
    })
}