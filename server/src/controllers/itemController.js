const { Item, CATEGORIES, ITEM_TYPES, ITEM_STATUSES } = require('../models/Item');
const { validateItemPayload, escapeRegex } = require('../validators/itemValidator');

/**
 * GET /api/items
 * Supports query params: search, type, category, status, sort (latest | oldest), limit
 */
async function getAllItems(req, res, next) {
  try {
    const { search, type, category, status, sort = 'latest', limit } = req.query;
    const filter = {};

    if (type && ITEM_TYPES.includes(type)) {
      filter.type = type;
    }

    if (category && CATEGORIES.includes(category)) {
      filter.category = category;
    }

    if (status && ITEM_STATUSES.includes(status)) {
      filter.status = status;
    }

    if (search && String(search).trim()) {
      const safeRegex = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.$or = [
        { itemName: safeRegex },
        { description: safeRegex },
        { location: safeRegex },
        { rollNo: safeRegex },
        { department: safeRegex },
        { studentName: safeRegex },
      ];
    }

    const sortOption = sort === 'oldest' ? { createdAt: 1 } : { createdAt: -1 };
    const parsedLimit = Number.parseInt(limit, 10);

    let query = Item.find(filter).sort(sortOption);
    if (!Number.isNaN(parsedLimit) && parsedLimit > 0 && parsedLimit <= 100) {
      query = query.limit(parsedLimit);
    }

    const items = await query.lean();

    return res.status(200).json({
      success: true,
      count: items.length,
      data: items,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/items/stats
 * Aggregates dashboard counts directly from MongoDB.
 */
async function getItemStats(req, res, next) {
  try {
    const [result] = await Item.aggregate([
      {
        $group: {
          _id: null,
          totalReports: { $sum: 1 },
          lostItems: {
            $sum: { $cond: [{ $eq: ['$type', 'Lost'] }, 1, 0] },
          },
          foundItems: {
            $sum: { $cond: [{ $eq: ['$type', 'Found'] }, 1, 0] },
          },
          returnedItems: {
            $sum: { $cond: [{ $eq: ['$status', 'Returned'] }, 1, 0] },
          },
          openItems: {
            $sum: { $cond: [{ $eq: ['$status', 'Open'] }, 1, 0] },
          },
        },
      },
    ]);

    const stats = result
      ? {
          totalReports: result.totalReports,
          lostItems: result.lostItems,
          foundItems: result.foundItems,
          returnedItems: result.returnedItems,
          openItems: result.openItems,
        }
      : {
          totalReports: 0,
          lostItems: 0,
          foundItems: 0,
          returnedItems: 0,
          openItems: 0,
        };

    return res.status(200).json({
      success: true,
      data: stats,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/items/:id
 * Retrieves a single item report by ID.
 */
async function getItemById(req, res, next) {
  try {
    const item = await Item.findById(req.params.id).lean();
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Item report not found.',
      });
    }

    return res.status(200).json({
      success: true,
      data: item,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/items
 * Creates a new Lost or Found item report.
 */
async function createItem(req, res, next) {
  try {
    const { errors, sanitizedData } = validateItemPayload(req.body, { isUpdate: false });
    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Please correct the highlighted fields.',
        errors,
      });
    }

    // New reports always begin as Open
    sanitizedData.status = 'Open';
    sanitizedData.returnedAt = null;

    const item = await Item.create(sanitizedData);

    return res.status(201).json({
      success: true,
      message: `${item.type} item report submitted successfully.`,
      data: item,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PUT /api/items/:id
 * Updates an existing item report.
 */
async function updateItem(req, res, next) {
  try {
    const { errors, sanitizedData } = validateItemPayload(req.body, { isUpdate: true });
    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Please correct the highlighted fields.',
        errors,
      });
    }

    if (Object.keys(sanitizedData).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid fields provided for update.',
      });
    }

    const updated = await Item.findByIdAndUpdate(
      req.params.id,
      { $set: sanitizedData },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: 'Item report not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Item report updated successfully.',
      data: updated,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/items/:id/status
 * Dedicated endpoint to mark an item as Returned or reopen it as Open.
 */
async function updateItemStatus(req, res, next) {
  try {
    const status = typeof req.body?.status === 'string' ? req.body.status.trim() : '';
    if (!ITEM_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be either Open or Returned.',
      });
    }

    const updated = await Item.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          status,
          returnedAt: status === 'Returned' ? new Date() : null,
        },
      },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: 'Item report not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message:
        status === 'Returned'
          ? 'Item marked as Returned. Glad it made it back!'
          : 'Item status reopened.',
      data: updated,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/items/:id
 * Deletes an item report permanently.
 */
async function deleteItem(req, res, next) {
  try {
    const deleted = await Item.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Item report not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Item report deleted successfully.',
      data: { id: deleted._id },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getAllItems,
  getItemStats,
  getItemById,
  createItem,
  updateItem,
  updateItemStatus,
  deleteItem,
};
