const mongoose = require('mongoose');

const itemImageSchema = new mongoose.Schema(
  {
    itemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Item',
      required: true,
      unique: true,
    },
    data: {
      type: Buffer,
      required: true,
    },
    contentType: {
      type: String,
      enum: ['image/jpeg', 'image/png'],
      required: true,
    },
    originalName: {
      type: String,
      trim: true,
      maxlength: 200,
    },
    size: {
      type: Number,
      required: true,
      max: 400 * 1024,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

const ItemImage = mongoose.model('ItemImage', itemImageSchema);

module.exports = ItemImage;
