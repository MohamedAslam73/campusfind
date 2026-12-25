const { Item, CATEGORIES, ITEM_TYPES, ITEM_STATUSES } = require('../models/Item');
const ItemImage = require('../models/ItemImage');
const { validateItemPayload, escapeRegex } = require('../validators/itemValidator');
const { sendReportConfirmationEmail } = require('../utils/emailService');
const { buildReportsWorkbookBuffer, getExportFilename } = require('../utils/excelExport');

/**
 * GET /api/items (Admin only)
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
 * GET /api/items/stats (Public — aggregate counts only, zero student PII)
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
 * GET /api/items/export?type=all|Lost|Found (Admin only)
 * Exports matching reports as a formatted Excel (.xlsx) spreadsheet.
 */
async function exportReports(req, res, next) {
  try {
    const rawType = typeof req.query.type === 'string' ? req.query.type.trim() : 'all';
    const filter = {};
    let exportType = 'all';

    if (rawType === 'Lost' || rawType === 'Found') {
      filter.type = rawType;
      exportType = rawType;
    } else if (rawType && rawType.toLowerCase() !== 'all') {
      return res.status(400).json({
        success: false,
        message: 'Export type must be "all", "Lost", or "Found".',
      });
    }

    const items = await Item.find(filter).sort({ createdAt: -1 }).lean();
    const buffer = await buildReportsWorkbookBuffer(items, exportType);
    const filename = getExportFilename(exportType);

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', buffer.length);

    return res.status(200).send(buffer);
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/items/:id (Admin only)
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
 * GET /api/items/:id/image (Admin only)
 * Streams the uploaded report image from MongoDB ItemImage collection.
 */
async function getItemImage(req, res, next) {
  try {
    const image = await ItemImage.findOne({ itemId: req.params.id }).lean();
    if (!image) {
      return res.status(404).json({
        success: false,
        message: 'No image available for this report.',
      });
    }

    const dataBuffer = Buffer.isBuffer(image.data) ? image.data : Buffer.from(image.data.buffer);
    res.setHeader('Content-Type', image.contentType);
    res.setHeader('Content-Length', dataBuffer.length);
    res.setHeader('Cache-Control', 'private, max-age=300');
    return res.status(200).send(dataBuffer);
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/items (Public — accepts JSON or multipart/form-data with optional image)
 * Saves report to MongoDB first, stores optional image, then attempts single confirmation email.
 */
async function createItem(req, res, next) {
  try {
    const idempotencyKey =
      (typeof req.body?.idempotencyKey === 'string' && req.body.idempotencyKey.trim()) ||
      (typeof req.headers['x-idempotency-key'] === 'string' &&
        req.headers['x-idempotency-key'].trim()) ||
      undefined;

    if (idempotencyKey) {
      const existing = await Item.findOne({ idempotencyKey }).lean();
      if (existing) {
        return res.status(200).json({
          success: true,
          message: `${existing.type} item report already submitted.`,
          data: existing,
          emailDelivery: {
            sent: Boolean(existing.confirmationEmailSent),
            status: existing.confirmationEmailStatus || 'sent',
            duplicatePrevented: true,
            message: 'Confirmation email already processed for this report.',
          },
        });
      }
    }

    const { errors, sanitizedData } = validateItemPayload(req.body, { isUpdate: false });
    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Please correct the highlighted fields.',
        errors,
      });
    }

    sanitizedData.status = 'Open';
    sanitizedData.returnedAt = null;
    sanitizedData.hasImage = Boolean(req.file);
    if (idempotencyKey) {
      sanitizedData.idempotencyKey = idempotencyKey;
    }

    const item = await Item.create(sanitizedData);

    if (req.file) {
      try {
        await ItemImage.create({
          itemId: item._id,
          data: req.file.buffer,
          contentType: req.file.mimetype,
          originalName: req.file.originalname,
          size: req.file.size,
        });
      } catch (imgErr) {
        await Item.findByIdAndUpdate(item._id, { $set: { hasImage: false } });
        throw imgErr;
      }
    }

    const emailDelivery = await sendReportConfirmationEmail(item);
    const savedItem = await Item.findById(item._id).lean();

    return res.status(201).json({
      success: true,
      message: `${item.type} item report submitted successfully.`,
      data: savedItem || item,
      emailDelivery,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PUT /api/items/:id (Admin only)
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
 * PATCH /api/items/:id/status (Admin only)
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
 * DELETE /api/items/:id (Admin only)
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

    await ItemImage.deleteOne({ itemId: deleted._id });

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
  exportReports,
  getItemById,
  getItemImage,
  createItem,
  updateItem,
  updateItemStatus,
  deleteItem,
};
