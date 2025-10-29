import cloudinary from "../config/cloudinary.js"
import fs from "fs"
import categoryModel from "../models/category.model.js"
import itemModel from "../models/item.model.js"

export const createItem = async (req, res) => {
    try {
        const { name, price, discountPrice, details, perperationTime, categoryId, isOnDiscount, isAvailable, addons } = req.body
        const imageFiles = req.files

        if (!name || !price) {
            return res.status(400).json({
                status: 400,
                error: "Name & Price are required!"
            })
        }

        const category = await categoryModel.findById(categoryId)
        if (!category) return res.status(404).json({ error: "Category not Found." })

        const uploadedImages = []

        if (imageFiles && imageFiles.length > 0) {
            for (const file of imageFiles) {
                const result = await cloudinary.uploader.upload(file.path, {
                    folder: "items"
                })

                uploadedImages.push(result.secure_url)
                fs.unlinkSync(file.path)
            }
        }

        const item = await itemModel.create({
            name: name,
            details: details,
            price: price,
            discountPrice: discountPrice,
            perperationTime: perperationTime,
            isOnDiscount: isOnDiscount,
            isAvailable: isAvailable,
            images: uploadedImages,
            categoryId: categoryId,
            addons: addons
        })

        await categoryModel.updateOne(
            { _id: categoryId },
            {
                $push: { items: item._id },
                $inc: { numberOfItems: 1 }
            })

        return res.status(201).json({
                status: 201,
                message: "Item created successfully.",
                item: item
            })

    } catch (err) {
        console.log(`Create Item Error: ${err}`)
        res.status(500).json({
            status: 500,
            error: "Internal server error!"
        })
    }
}


export const getItems = async (req, res) => {
    try {

        const { category, minPrice, maxPrice, isAvailable } = req.query

        const filter = {}

        if (category) filter.categoryId = category
        if (isAvailable) filter.isAvailable = isAvailable === "true"
        if (minPrice && maxPrice) {
            filter.price = { $gte: minPrice, $lte: maxPrice }
        } else if (minPrice) {
            filter.price = { $gte: minPrice }
        } else if (maxPrice) {
            filter.price = { $lte: maxPrice }
        }

        const categories = await categoryModel.find()

        const categoryWithItems = await Promise.all(
            categories.map(async (category) => {
                const items = await itemModel.find({
                    categoryId: category._id,
                    ...filter
                })

                return {
                    _id: category._id,
                    name: category.name,
                    description: category.description,
                    images: category.images,
                    items
                }
            })
        )

        return res.status(200).json({
            status: 200,
            message: "Items fetched successfully",
            categories: categoryWithItems
        })

    } catch (err) {
        console.log(`Get Item Error: ${err}`)
        res.status(500).json({
            status: 500,
            error: "Internal server error!"
        })
    }
}

export const updateItem = async (req, res) => {
    try {
        const id = req.params.id
        const { name, price, discountPrice, details, preparationTime, categoryId, isOnDiscount, isAvailable } = req.body
        const imageFiles = req.files

        const item = await itemModel.findById(id)

        if (!item) {
            return res.status(404).json({
                status: 404,
                error: "Item not found"
            })
        }

        if (name) item.name = name
        if (price) item.price = price
        if (discountPrice) item.discountPrice = price
        if (details) item.details = details
        if (preparationTime) item.preparationTime = preparationTime
        if (categoryId) item.categoryId = categoryId
        if (isOnDiscount) item.isOnDiscount = isOnDiscount
        if (isAvailable) item.isAvailable = isAvailable

        if (imageFiles && imageFiles.length > 0) {
            const uploadedImages = []
            for (const file of imageFiles) {
                const result = await cloudinary.uploader.upload(file.path, {
                    folder: "items"
                })

                uploadedImages.push(result.secure_url)
                fs.unlinkSync(file.path)
            }

            item.images = uploadedImages
        }

        await item.save()

        return res.status(200).json({
            status: 200,
            message: "Item Updated Successfully.",
            item: item
        })

    }
    catch (err) {
        console.log(`Update Item Error` + err)
        res.status(500).json({
            status: 500,
            error: "Internal server error!"
        })
    }
}


export const deleteItem = async (req, res) => {
    try {
        const id = req.params.id

        const item = await itemModel.findByIdAndDelete(id)

        if (!item) {
            return res.status(400).json({
                status: 404,
                error: "Item not found."
            })
        }

        return res.status(200).json({
            status: 200,
            message: "Item deleted successfully."
        })

    }
    catch (err) {
        console.log(`Update Item Error: ${err}`)
        res.status(500).json({
            status: 500,
            error: "Internal server error!"
        })
    }
}