const mongoose = require('mongoose');
const {
  Item,
  CATEGORIES,
  ITEM_TYPES,
  ITEM_STATUSES,
  TRACKING_STATUSES,
} = require('../models/Item');
const ItemImage = require('../models/ItemImage');
const { validateItemPayload, escapeRegex } = require('../validators/itemValidator');
const {
  sendFoundItemSubmissionReceipt,
  sendLostItemSubmissionReceipt,
  sendLostItemReturnReceipt,
  sendFoundItemReturnConfirmation,
} = require('../utils/emailService');
const { buildReportsWorkbookBuffer, getExportFilename } = require('../utils/excelExport');

/**
 * Resolves and executes the return email workflow for a confirmed return.
 * Sends separate personalized emails to:
 * 1. The Lost Item owner (if Lost item exists)
 * 2. The linked Found Item reporter (if linked Found item exists, zero owner PII)
 */
async function triggerReturnNotifications(primaryItem) {
  const results = {};
  let lostItem = null;
  let foundItem = null;

  if (primaryItem.type === 'Lost') {
    lostItem = primaryItem;
    if (primaryItem.linkedItemId) {
      const linked = await Item.findById(primaryItem.linkedItemId);
      if (linked && linked.type === 'Found') {
        foundItem = linked;
      }
    }
  } else if (primaryItem.type === 'Found') {
    foundItem = primaryItem;
    if (primaryItem.linkedItemId) {
      const linked = await Item.findById(primaryItem.linkedItemId);
      if (linked && linked.type === 'Lost') {
        lostItem = linked;
      }
    }
  }

  // Sync linked report to Returned Successfully if both are linked
  if (lostItem && foundItem) {
    const partnerId =
      String(primaryItem._id) === String(lostItem._id) ? foundItem._id : lostItem._id;
    await Item.findByIdAndUpdate(partnerId, {
      $set: {
        status: 'Returned',
        trackingStatus: 'Returned Successfully',
        returnedAt: primaryItem.returnedAt || new Date(),
      },
    });
  }

  if (lostItem) {
    results.ownerReturnReceipt = await sendLostItemReturnReceipt(lostItem);
  }
  if (foundItem) {
    results.finderReturnReceipt = await sendFoundItemReturnConfirmation(foundItem);
  }

  return results;
}

/**
 * GET /api/items/public (Public — privacy-safe! Image availability & location only, ZERO student PII)
 */
async function getPublicItems(req, res, next) {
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
      filter.$or = [{ itemName: safeRegex }, { location: safeRegex }];
    }

    const sortOption = sort === 'oldest' ? { createdAt: 1 } : { createdAt: -1 };
    const parsedLimit = Number.parseInt(limit, 10);

    let query = Item.find(filter)
      .select('_id itemName type category location date status trackingStatus hasImage createdAt')
      .sort(sortOption);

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
 * GET /api/items (Admin only)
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
 * POST /api/items (Public — JSON or multipart/form-data)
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
          message: 'Submission already received.',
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
    sanitizedData.trackingStatus = sanitizedData.type === 'Found' ? 'Found' : 'Searching';
    sanitizedData.returnedAt = null;
    sanitizedData.hasImage = Boolean(req.file);
    sanitizedData.notifications = {
      submissionReceipt: { status: 'pending', sentAt: null, error: null },
      ownerReturnReceipt: { status: 'not_applicable', sentAt: null, error: null },
      finderReturnReceipt: { status: 'not_applicable', sentAt: null, error: null },
    };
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

    const emailDelivery =
      item.type === 'Found'
        ? await sendFoundItemSubmissionReceipt(item)
        : await sendLostItemSubmissionReceipt(item);

    const emailStatus = ['sent', 'failed'].includes(emailDelivery.status)
      ? emailDelivery.status
      : 'pending';

    return res.status(201).json({
      success: true,
      message: `${item.type} item report submitted successfully.`,
      emailDelivery: {
        sent: emailStatus === 'sent',
        status: emailStatus,
        duplicatePrevented: false,
        message:
          emailStatus === 'sent'
            ? 'Confirmation email sent.'
            : emailStatus === 'failed'
              ? 'Report saved successfully, but email delivery failed.'
              : 'Report saved successfully.',
      },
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

    if (sanitizedData.status === 'Returned') {
      sanitizedData.trackingStatus = 'Returned Successfully';
    } else if (sanitizedData.status === 'Open') {
      const existing = await Item.findById(req.params.id).lean();
      if (existing && existing.trackingStatus === 'Returned Successfully') {
        sanitizedData.trackingStatus = existing.type === 'Found' ? 'Found' : 'Searching';
      }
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

    let notificationResults = null;
    if (updated.trackingStatus === 'Returned Successfully') {
      notificationResults = await triggerReturnNotifications(updated);
    }

    const refreshed = await Item.findById(updated._id).lean();

    return res.status(200).json({
      success: true,
      message: 'Item report updated successfully.',
      data: refreshed || updated,
      notificationResults,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/items/:id/status (Admin only)
 * Supports `status` ('Open' | 'Returned') and/or `trackingStatus` (TRACKING_STATUSES).
 * Triggers return receipt emails ONLY when confirmed as Returned Successfully.
 */
async function updateItemStatus(req, res, next) {
  try {
    const rawStatus = typeof req.body?.status === 'string' ? req.body.status.trim() : '';
    const rawTracking =
      typeof req.body?.trackingStatus === 'string' ? req.body.trackingStatus.trim() : '';

    const existing = await Item.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Item report not found.',
      });
    }

    let nextStatus = existing.status;
    let nextTracking = existing.trackingStatus;

    if (rawTracking) {
      if (!TRACKING_STATUSES.includes(rawTracking)) {
        return res.status(400).json({
          success: false,
          message: `Invalid tracking status. Must be one of: ${TRACKING_STATUSES.join(', ')}.`,
        });
      }
      nextTracking = rawTracking;
      nextStatus = rawTracking === 'Returned Successfully' ? 'Returned' : 'Open';
    } else if (rawStatus) {
      if (!ITEM_STATUSES.includes(rawStatus)) {
        return res.status(400).json({
          success: false,
          message: 'Status must be either Open or Returned.',
        });
      }
      nextStatus = rawStatus;
      nextTracking =
        rawStatus === 'Returned'
          ? 'Returned Successfully'
          : existing.type === 'Found'
            ? 'Found'
            : 'Searching';
    } else {
      return res.status(400).json({
        success: false,
        message: 'Provide status or trackingStatus to update.',
      });
    }

    const updated = await Item.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          status: nextStatus,
          trackingStatus: nextTracking,
          returnedAt: nextTracking === 'Returned Successfully' ? new Date() : null,
        },
      },
      { new: true, runValidators: true }
    );

    let notificationResults = null;
    if (nextTracking === 'Returned Successfully') {
      notificationResults = await triggerReturnNotifications(updated);
    }

    const refreshed = await Item.findById(updated._id).lean();

    return res.status(200).json({
      success: true,
      message:
        nextTracking === 'Returned Successfully'
          ? 'Item marked as Returned Successfully.'
          : `Tracking status updated to "${nextTracking}".`,
      data: refreshed || updated,
      notificationResults,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/items/:id/link (Admin only)
 * Links a Lost item report with a matching Found item report (or unlinks when linkedItemId is null).
 */
async function linkRelatedReport(req, res, next) {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Item report not found.',
      });
    }

    const { linkedItemId } = req.body || {};

    if (!linkedItemId) {
      if (item.linkedItemId) {
        await Item.findByIdAndUpdate(item.linkedItemId, { $set: { linkedItemId: null } });
      }
      item.linkedItemId = null;
      await item.save();
      return res.status(200).json({
        success: true,
        message: 'Report link removed.',
        data: item,
      });
    }

    if (!mongoose.Types.ObjectId.isValid(linkedItemId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid linkedItemId format.',
      });
    }

    if (String(linkedItemId) === String(item._id)) {
      return res.status(400).json({
        success: false,
        message: 'A report cannot be linked to itself.',
      });
    }

    const partner = await Item.findById(linkedItemId);
    if (!partner) {
      return res.status(404).json({
        success: false,
        message: 'Linked report not found.',
      });
    }

    if (partner.type === item.type) {
      return res.status(400).json({
        success: false,
        message: `Cannot link two ${item.type} reports. Link a Lost report with a Found report.`,
      });
    }

    item.linkedItemId = partner._id;
    partner.linkedItemId = item._id;
    await Promise.all([item.save(), partner.save()]);

    return res.status(200).json({
      success: true,
      message: `Linked with ${partner.type} report "${partner.itemName}".`,
      data: item,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/items/:id/notifications/retry (Admin only)
 * Retries ONLY failed or pending notifications for a report. Never resends sent ones.
 */
async function retryItemNotifications(req, res, next) {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Item report not found.',
      });
    }

    const notif = item.notifications || {};
    const results = {};
    let attempted = 0;

    const subStatus = notif.submissionReceipt?.status;
    if (subStatus === 'failed' || subStatus === 'pending') {
      attempted += 1;
      results.submissionReceipt =
        item.type === 'Found'
          ? await sendFoundItemSubmissionReceipt(item)
          : await sendLostItemSubmissionReceipt(item);
    }

    if (item.trackingStatus === 'Returned Successfully') {
      const ownerStatus = notif.ownerReturnReceipt?.status;
      if (item.type === 'Lost' && (ownerStatus === 'failed' || ownerStatus === 'pending')) {
        attempted += 1;
        results.ownerReturnReceipt = await sendLostItemReturnReceipt(item);
      }

      const finderStatus = notif.finderReturnReceipt?.status;
      if (item.type === 'Found' && (finderStatus === 'failed' || finderStatus === 'pending')) {
        attempted += 1;
        results.finderReturnReceipt = await sendFoundItemReturnConfirmation(item);
      }
    }

    const refreshed = await Item.findById(item._id).lean();

    if (attempted === 0) {
      return res.status(200).json({
        success: true,
        message: 'No pending or failed notifications to retry.',
        data: refreshed,
        results,
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Notification retry processed.',
      data: refreshed,
      results,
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

    if (deleted.linkedItemId) {
      await Item.findByIdAndUpdate(deleted.linkedItemId, { $set: { linkedItemId: null } });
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
  getPublicItems,
  getAllItems,
  getItemStats,
  exportReports,
  getItemById,
  getItemImage,
  createItem,
  updateItem,
  updateItemStatus,
  linkRelatedReport,
  retryItemNotifications,
  deleteItem,
};
