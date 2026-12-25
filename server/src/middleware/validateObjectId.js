const mongoose = require('mongoose');

/**
 * Ensures `:id` route parameter is a valid MongoDB ObjectId before hitting DB.
 */
function validateObjectId(req, res, next) {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid item ID format.',
    });
  }
  return next();
}

module.exports = validateObjectId;
