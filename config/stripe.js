import dotenv from "dotenv"
dotenv.config()
import Stripe from "stripe"

const getStripe = () => {
    if (!process.env.STRIPE_SECRET_KEY) {
        throw new Error("STRIPE_SECRET_KEY is not set")
    }
    return new Stripe(process.env.STRIPE_SECRET_KEY, {
        apiVersion: "2025-09-30.clover"
    })
}

export default getStripe
