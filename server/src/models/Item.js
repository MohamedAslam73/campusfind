const mongoose = require('mongoose');

const CATEGORIES = [
  'ID Card',
  'Electronics',
  'Books',
  'Wallet',
  'Keys',
  'Accessories',
  'Others',
];

const ITEM_TYPES = ['Lost', 'Found'];
const ITEM_STATUSES = ['Open', 'Returned'];
const TRACKING_STATUSES = [
  'Searching',
  'Found',
  'Delivered to Admin',
  'Handed Over to Admin',
  'Returned Successfully',
  'Not Returned',
];

const NOTIFICATION_STATES = ['pending', 'sent', 'failed', 'not_applicable'];

const DEPARTMENTS = [
  'CSE',
  'IT',
  'AI&DS',
  'ECE',
  'EEE',
  'MECH',
  'CIVIL',
  'AUTO',
  'AERO',
  'BT',
  'FT',
  'TEXTILE',
  'MCA',
  'MBA',
  'Other',
];

const STUDY_YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year', 'PG / Other'];

const notificationEntrySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: NOTIFICATION_STATES,
      default: 'not_applicable',
    },
    sentAt: {
      type: Date,
      default: null,
    },
    error: {
      type: String,
      default: null,
    },
  },
  { _id: false }
);

const itemSchema = new mongoose.Schema(
  {
    itemName: {
      type: String,
      required: [true, 'Item name is required'],
      trim: true,
      minlength: [2, 'Item name must be at least 2 characters'],
      maxlength: [100, 'Item name cannot exceed 100 characters'],
    },
    type: {
      type: String,
      required: [true, 'Report type (Lost or Found) is required'],
      enum: {
        values: ITEM_TYPES,
        message: 'Report type must be either Lost or Found',
      },
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: CATEGORIES,
        message: `Category must be one of: ${CATEGORIES.join(', ')}`,
      },
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
      minlength: [2, 'Location must be at least 2 characters'],
      maxlength: [150, 'Location cannot exceed 150 characters'],
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
    },
    studentName: {
      type: String,
      required: [true, 'Student name is required'],
      trim: true,
      minlength: [2, 'Student name must be at least 2 characters'],
      maxlength: [80, 'Student name cannot exceed 80 characters'],
    },
    rollNo: {
      type: String,
      required: [true, 'Roll number is required'],
      trim: true,
      uppercase: true,
      minlength: [4, 'Roll number must be at least 4 characters'],
      maxlength: [20, 'Roll number cannot exceed 20 characters'],
    },
    department: {
      type: String,
      required: [true, 'Department is required'],
      enum: {
        values: DEPARTMENTS,
        message: `Department must be one of: ${DEPARTMENTS.join(', ')}`,
      },
    },
    year: {
      type: String,
      required: [true, 'Year of study is required'],
      enum: {
        values: STUDY_YEARS,
        message: `Year must be one of: ${STUDY_YEARS.join(', ')}`,
      },
    },
    phone: {
      type: String,
      required: [true, 'Contact phone number is required'],
      trim: true,
      maxlength: [20, 'Phone number cannot exceed 20 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email ID is required'],
      trim: true,
      lowercase: true,
      maxlength: [120, 'Email ID cannot exceed 120 characters'],
    },
    status: {
      type: String,
      enum: {
        values: ITEM_STATUSES,
        message: 'Status must be either Open or Returned',
      },
      default: 'Open',
    },
    trackingStatus: {
      type: String,
      enum: {
        values: TRACKING_STATUSES,
        message: `Tracking status must be one of: ${TRACKING_STATUSES.join(', ')}`,
      },
      default: function defaultTrackingStatus() {
        return this.type === 'Found' ? 'Found' : 'Searching';
      },
    },
    linkedItemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Item',
      default: null,
    },
    returnedAt: {
      type: Date,
      default: null,
    },
    hasImage: {
      type: Boolean,
      default: false,
    },
    notifications: {
      submissionReceipt: {
        type: notificationEntrySchema,
        default: () => ({ status: 'pending', sentAt: null, error: null }),
      },
      ownerReturnReceipt: {
        type: notificationEntrySchema,
        default: () => ({ status: 'not_applicable', sentAt: null, error: null }),
      },
      finderReturnReceipt: {
        type: notificationEntrySchema,
        default: () => ({ status: 'not_applicable', sentAt: null, error: null }),
      },
    },
    confirmationEmailSent: {
      type: Boolean,
      default: false,
    },
    confirmationEmailStatus: {
      type: String,
      enum: ['pending', 'sent', 'failed', 'skipped'],
      default: 'pending',
    },
    confirmationEmailError: {
      type: String,
      default: null,
    },
    idempotencyKey: {
      type: String,
      trim: true,
      default: undefined,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Indexes for fast filtering, searching, sorting, and duplicate-retry prevention
itemSchema.index({ type: 1, category: 1, status: 1, createdAt: -1 });
itemSchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });
itemSchema.index({
  itemName: 'text',
  description: 'text',
  location: 'text',
  rollNo: 'text',
});

const Item = mongoose.model('Item', itemSchema);

module.exports = {
  Item,
  CATEGORIES,
  ITEM_TYPES,
  ITEM_STATUSES,
  TRACKING_STATUSES,
  NOTIFICATION_STATES,
  DEPARTMENTS,
  STUDY_YEARS,
};
