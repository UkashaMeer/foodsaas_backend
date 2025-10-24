import mongoose, { Schema } from "mongoose";

const CategorySchema = new Schema({
    name: {type: String, unique: true},
    numberOfItems: Number,
    items: [ {type: mongoose.Schema.Types.ObjectId, ref: "Item"} ],
    description: String,
    images: [String],
    isActive: {type: Boolean, default: true}
}, {timestamps: true})


export default mongoose.model("Category", CategorySchema)