const Category = require('../models/Category');

/**
 * Create a new category
 */
exports.createCategory = async (req, res, next) => {
  try {
    const { name, description, image_url } = req.body;

    // 1. Check if an active category with this name already exists
    const existingCategory = await Category.findByName(name);
    if (existingCategory) {
      return res.status(409).json({
        success: false,
        message: 'An active category with this name already exists.'
      });
    }

    // 2. Create the category
    const category = await Category.create({ name, description, image_url });

    res.status(201).json({
      success: true,
      message: 'Category created successfully.',
      category
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all active categories
 */
exports.getCategories = async (req, res, next) => {
  try {
    const categories = await Category.getAll();
    res.status(200).json({
      success: true,
      count: categories.length,
      categories
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update an existing category
 */
exports.updateCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, description, image_url } = req.body;

    // 1. Verify the category exists and is active
    const category = await Category.findById(id);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found.'
      });
    }

    // 2. If name is changing, ensure it doesn't conflict with another active category
    if (name && name.toLowerCase() !== category.name.toLowerCase()) {
      const existingCategory = await Category.findByName(name);
      if (existingCategory) {
        return res.status(409).json({
          success: false,
          message: 'An active category with this name already exists.'
        });
      }
    }

    // 3. Perform the update
    const updatedCategory = await Category.update(id, { name, description, image_url });

    res.status(200).json({
      success: true,
      message: 'Category updated successfully.',
      category: updatedCategory
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete a category (soft delete)
 */
exports.deleteCategory = async (req, res, next) => {
  try {
    const { id } = req.params;

    // 1. Verify the category exists
    const category = await Category.findById(id);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found.'
      });
    }

    // 2. Prevent deletion if there are active dishes linked to this category
    const hasDishes = await Category.hasActiveDishes(id);
    if (hasDishes) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete category because it contains active dishes. Please delete or reassign the dishes first.'
      });
    }

    // 3. Soft-delete category
    const deleted = await Category.delete(id);
    if (!deleted) {
      return res.status(500).json({
        success: false,
        message: 'Failed to delete category.'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Category deleted successfully.'
    });
  } catch (error) {
    next(error);
  }
};
