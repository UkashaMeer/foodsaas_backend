import cloudinary from "../config/cloudinary.js";
import fs from "fs"
import categoryModel from "../models/category.model.js"

export const createCategory = async (req, res) => {
    try {

        const { name, description, isActive } = req.body

        if (!name) return res.status(400).json({
            status: 400,
            error: "Name is required"
        })

        const imageFiles = req.files
        const uploadedImages = []

        for (const file of imageFiles) {
            const result = await cloudinary.uploader.upload(file.path, {
                folder: "categories"
            })

            uploadedImages.push(result.secure_url)
            fs.unlinkSync(file.path)
        }

        const category = await categoryModel.create({
            name: name,
            description: description,
            images: uploadedImages,
            numberOfItems: 0,
            isActive: isActive
        })

        return res.status(201).json({
            status: 201,
            message: "Category Created Successfully.",
            category
        })
    }
    catch (err) {
        console.error(`Create Category Error: ${err}`)
        return res.status(500).json({
            status: 500,
            error: "Internal Server Error."
        })
    }

}


export const getCategories = async (req, res) => {
    try {

        const categories = await categoryModel.find({}).populate("items")

        if (!categories) return res.status(400).json({
            status: 404,
            error: "No Categories Found",
        })

        return res.status(200).json({
            status: 200,
            message: "All Categories.",
            categories: categories
        })

    } catch (err) {
        console.error(`Get Categories Error: ${err}`)
        return res.status(500).json({
            status: 500,
            error: "Internal Server Error."
        })
    }
}


export const updateCategory = async (req, res) => {
    try {
        const id = req.params.id
        let { name, description, isActive } = req.body
        const imageFiles = req.files

        const category = await categoryModel.findById(id)

        if (!category) {
            return res.status(400).json({
                status: 404,
                error: "Category not found."
            })
        }

        if (name) category.name = name
        if (description) category.description = description
        if (isActive === "true") isActive = true;
        if (isActive === "false") isActive = false;
        if (typeof isActive === "boolean") category.isActive = isActive

        if (imageFiles && imageFiles.length > 0) {
            const uploadedImages = []
            for (const file of imageFiles) {
                const result = await cloudinary.uploader.upload(file.path, {
                    folder: "categories"
                })

                uploadedImages.push(result.secure_url)
                fs.unlinkSync(file.path)
            }

            category.images = uploadedImages
        }

        await category.save()

        return res.status(200).json({
            status: 200,
            message: "Category updated successfully.",
            category
        })


    } catch (err) {
        console.error(`Update Category Error: ${err}`)
        return res.status(500).json({
            status: 500,
            error: "Internal Server Error."
        })
    }
}


export const deleteCategory = async (req, res) => {
    try {

        const id = req.params.id

        const category = await categoryModel.findByIdAndDelete(id)

        if (!category) {
            return res.status(400).json({
                status: 404,
                error: "Category not found."
            })
        }

        return res.status(200).json({
            status: 200,
            message: "Category deleted successfully."
        })

    } catch (err) {
        console.error(`Delete Category Error: ${err}`)
        return res.status(500).json({
            status: 500,
            error: "Internal Server Error."
        })
    }
}