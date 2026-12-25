const express = require('express');
const validateObjectId = require('../middleware/validateObjectId');
const { requireAdmin } = require('../middleware/adminAuth');
const { optionalImageUpload } = require('../middleware/uploadImage');
const {
  getAllItems,
  getItemStats,
  exportReports,
  getItemById,
  getItemImage,
  createItem,
  updateItem,
  updateItemStatus,
  deleteItem,
} = require('../controllers/itemController');

const router = express.Router();

// Public aggregate statistics only (zero student PII)
router.get('/stats', getItemStats);

// Admin-only Excel export (declared before /:id)
router.get('/export', requireAdmin, exportReports);

// Public submission + Admin-only listing (student privacy model)
router
  .route('/')
  .get(requireAdmin, getAllItems)
  .post(optionalImageUpload, createItem);

// Admin-only single report operations & image access
router.get('/:id/image', validateObjectId, requireAdmin, getItemImage);

router
  .route('/:id')
  .all(validateObjectId, requireAdmin)
  .get(getItemById)
  .put(updateItem)
  .delete(deleteItem);

router.patch('/:id/status', validateObjectId, requireAdmin, updateItemStatus);

module.exports = router;
