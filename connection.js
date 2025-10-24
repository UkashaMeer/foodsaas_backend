import mongoose from "mongoose"

export const connectMongodb = async (connection) => {
    const db = await mongoose.connect(connection)
    return db
}