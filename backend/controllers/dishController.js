const Dish = require('../models/Dish');
const Category = require('../models/Category');

/**
 * Add a new dish
 */
exports.createDish = async (req, res, next) => {
  try {
    const { category_id, name, description, price, image_url, is_available } = req.body;

    // 1. Verify that the referenced category exists and is active
    const category = await Category.findById(category_id);
    if (!category) {
      return res.status(404).json({
        success: false,
        message: `Category with ID ${category_id} not found or has been deleted.`
      });
    }

    // 2. Check if a dish with the same name already exists in this category
    const existingDish = await Dish.findByNameAndCategory(name, category_id);
    if (existingDish) {
      return res.status(409).json({
        success: false,
        message: `An active dish with the name "${name}" already exists in this category.`
      });
    }

    // 3. Create the dish
    const dish = await Dish.create({
      category_id,
      name,
      description,
      price,
      image_url,
      is_available
    });

    res.status(201).json({
      success: true,
      message: 'Dish created successfully.',
      dish
    });
  } catch (error) {
    next(error);
  }
};

/**
 * List all active dishes (with optional filters)
 */
exports.getDishes = async (req, res, next) => {
  try {
    const { category_id, is_available } = req.query;

    const dishes = await Dish.getAll({
      categoryId: category_id,
      isAvailable: is_available
    });

    res.status(200).json({
      success: true,
      count: dishes.length,
      dishes
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Edit an existing dish
 */
exports.updateDish = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { category_id, name, description, price, image_url, is_available } = req.body;

    // 1. Verify the dish exists and is active
    const dish = await Dish.findById(id);
    if (!dish) {
      return res.status(404).json({
        success: false,
        message: 'Dish not found.'
      });
    }

    // 2. If changing category, verify new category exists
    const targetCategoryId = category_id !== undefined ? category_id : dish.category_id;
    if (category_id !== undefined && category_id !== dish.category_id) {
      const category = await Category.findById(category_id);
      if (!category) {
        return res.status(404).json({
          success: false,
          message: `Category with ID ${category_id} not found or has been deleted.`
        });
      }
    }

    // 3. If changing name or category, check for duplicates in the target category
    const targetName = name !== undefined ? name : dish.name;
    const hasNameChanged = name !== undefined && name.toLowerCase() !== dish.name.toLowerCase();
    const hasCategoryChanged = category_id !== undefined && category_id !== dish.category_id;

    if (hasNameChanged || hasCategoryChanged) {
      const duplicateDish = await Dish.findByNameAndCategory(targetName, targetCategoryId);
      if (duplicateDish && duplicateDish.id !== Number(id)) {
        return res.status(409).json({
          success: false,
          message: `An active dish with the name "${targetName}" already exists in the target category.`
        });
      }
    }

    // 4. Perform update
    const updatedDish = await Dish.update(id, {
      category_id,
      name,
      description,
      price,
      image_url,
      is_available
    });

    res.status(200).json({
      success: true,
      message: 'Dish updated successfully.',
      dish: updatedDish
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete a dish (soft delete)
 */
exports.deleteDish = async (req, res, next) => {
  try {
    const { id } = req.params;

    // 1. Verify the dish exists
    const dish = await Dish.findById(id);
    if (!dish) {
      return res.status(404).json({
        success: false,
        message: 'Dish not found.'
      });
    }

    // 2. Soft-delete the dish
    const deleted = await Dish.delete(id);
    if (!deleted) {
      return res.status(500).json({
        success: false,
        message: 'Failed to delete dish.'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Dish deleted successfully.'
    });
  } catch (error) {
    next(error);
  }
};
