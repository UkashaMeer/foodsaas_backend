import mongoose, { Schema } from "mongoose";

const CartItemSchema = new Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User"},
  guestId: {type: String},
  itemId: { type: mongoose.Schema.Types.ObjectId, ref: "Item", required: true },
  quantity: { type: Number, default: 1 },
  selectedAddons: [
    {
      categoryName: String,
      options: [
        {
          name: String,
          price: Number
        }
      ]
    }
  ],
  subtotal: Number,
}, { timestamps: true });

export default mongoose.model("CartItem", CartItemSchema);
