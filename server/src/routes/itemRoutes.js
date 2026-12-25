const express = require('express');
const validateObjectId = require('../middleware/validateObjectId');
const { requireAdmin } = require('../middleware/adminAuth');
const {
  getAllItems,
  getItemStats,
  getItemById,
  createItem,
  updateItem,
  updateItemStatus,
  deleteItem,
} = require('../controllers/itemController');

const router = express.Router();

// Note: `/stats` must be declared before `/:id` so Express doesn't treat "stats" as an ID.
router.get('/stats', getItemStats);

// Public user routes: browse reports and submit new Lost/Found items
router.route('/').get(getAllItems).post(createItem);

router
  .route('/:id')
  .all(validateObjectId)
  .get(getItemById)
  .put(requireAdmin, updateItem)
  .delete(requireAdmin, deleteItem);

router.patch('/:id/status', validateObjectId, requireAdmin, updateItemStatus);

module.exports = router;
