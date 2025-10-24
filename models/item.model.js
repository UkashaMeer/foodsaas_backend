import mongoose, { Schema } from "mongoose";

const AddonOptionsSchema = new Schema({
    name: {type: String, required: true},
    price: {type: Number, required: true},
    discountPrice: {type: Number, default: null},
    isAvailable: {type: Boolean, default: null}
})

const AddonCategorySchema = new Schema({
    name: {type: String, required: true},
    isRequired: {type: Boolean, default: false},
    maxSelectable: {type: Number, default: 1},
    options: [AddonOptionsSchema]
})

const ItemSchema = new Schema({
    name: {type: String, required: true},
    details: {type: String, default: null},
    price: {type: Number, required: true},
    discountPrice: {type: Number, default: null},
    isOnDiscount: {type: Boolean, default: false},
    isAvailable: {type: Boolean, default: true},
    preparationTime: {type: Number, default: null},
    ratingCount: {type: Number, default: null},
    averageRating: {type: Number, default: null},
    categoryId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Category"
    },
    images: [String],
    addons:[AddonCategorySchema]

})

export default mongoose.model("Item", ItemSchema)