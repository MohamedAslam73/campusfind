const {
  CATEGORIES,
  ITEM_TYPES,
  ITEM_STATUSES,
  DEPARTMENTS,
  STUDY_YEARS,
} = require('../models/Item');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^[+]?[\d\s\-()]{10,15}$/;
const ROLL_NO_REGEX = /^[A-Z0-9\-/]{4,20}$/i;

function isValidEmail(value) {
  return EMAIL_REGEX.test(String(value || '').trim());
}

function isValidPhone(value) {
  const trimmed = String(value || '').trim();
  const digitsOnly = trimmed.replace(/\D/g, '');
  return PHONE_REGEX.test(trimmed) && digitsOnly.length >= 10 && digitsOnly.length <= 15;
}

function isValidRollNo(value) {
  return ROLL_NO_REGEX.test(String(value || '').trim());
}

function isValidDate(value) {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return false;
  // Allow 1-day tolerance for timezone differences
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return parsed <= tomorrow;
}

/**
 * Validates and sanitizes item payload for create and update requests.
 * Returns { errors, sanitizedData }.
 */
function validateItemPayload(body = {}, { isUpdate = false } = {}) {
  const errors = {};
  const sanitizedData = {};

  const shouldValidate = (field) => !isUpdate || Object.prototype.hasOwnProperty.call(body, field);

  if (shouldValidate('itemName')) {
    const val = typeof body.itemName === 'string' ? body.itemName.trim() : '';
    if (!val) errors.itemName = 'Item name is required.';
    else if (val.length < 2) errors.itemName = 'Item name must be at least 2 characters.';
    else if (val.length > 100) errors.itemName = 'Item name cannot exceed 100 characters.';
    else sanitizedData.itemName = val;
  }

  if (shouldValidate('type')) {
    const val = typeof body.type === 'string' ? body.type.trim() : '';
    if (!ITEM_TYPES.includes(val)) errors.type = 'Type must be either Lost or Found.';
    else sanitizedData.type = val;
  }

  if (shouldValidate('category')) {
    const val = typeof body.category === 'string' ? body.category.trim() : '';
    if (!CATEGORIES.includes(val)) {
      errors.category = `Category must be one of: ${CATEGORIES.join(', ')}.`;
    } else sanitizedData.category = val;
  }

  if (shouldValidate('description')) {
    const val = typeof body.description === 'string' ? body.description.trim() : '';
    if (!val) errors.description = 'Description is required.';
    else if (val.length < 10) errors.description = 'Description must be at least 10 characters.';
    else if (val.length > 1000) errors.description = 'Description cannot exceed 1000 characters.';
    else sanitizedData.description = val;
  }

  if (shouldValidate('location')) {
    const val = typeof body.location === 'string' ? body.location.trim() : '';
    if (!val) errors.location = 'Location is required.';
    else if (val.length < 2) errors.location = 'Location must be at least 2 characters.';
    else if (val.length > 150) errors.location = 'Location cannot exceed 150 characters.';
    else sanitizedData.location = val;
  }

  if (shouldValidate('date')) {
    if (!body.date) errors.date = 'Date is required.';
    else if (!isValidDate(body.date)) {
      errors.date = 'Please provide a valid date (not in the future).';
    } else sanitizedData.date = new Date(body.date);
  }

  if (shouldValidate('studentName')) {
    const val = typeof body.studentName === 'string' ? body.studentName.trim() : '';
    if (!val) errors.studentName = 'Student name is required.';
    else if (val.length < 2) errors.studentName = 'Student name must be at least 2 characters.';
    else if (val.length > 80) errors.studentName = 'Student name cannot exceed 80 characters.';
    else sanitizedData.studentName = val;
  }

  if (shouldValidate('rollNo')) {
    const val = typeof body.rollNo === 'string' ? body.rollNo.trim().toUpperCase() : '';
    if (!val) errors.rollNo = 'Roll number is required.';
    else if (!isValidRollNo(val)) {
      errors.rollNo = 'Enter a valid roll number (e.g., 22BCS045).';
    } else sanitizedData.rollNo = val;
  }

  if (shouldValidate('department')) {
    const val = typeof body.department === 'string' ? body.department.trim() : '';
    if (!DEPARTMENTS.includes(val)) {
      errors.department = 'Please select a valid KCT department.';
    } else sanitizedData.department = val;
  }

  if (shouldValidate('year')) {
    const val = typeof body.year === 'string' ? body.year.trim() : '';
    if (!STUDY_YEARS.includes(val)) {
      errors.year = 'Please select a valid year of study.';
    } else sanitizedData.year = val;
  }

  if (shouldValidate('phone')) {
    const val = typeof body.phone === 'string' ? body.phone.trim() : '';
    if (!val) errors.phone = 'Contact phone number is required.';
    else if (!isValidPhone(val)) {
      errors.phone = 'Enter a valid 10-digit phone number.';
    } else sanitizedData.phone = val;
  }

  if (shouldValidate('email')) {
    const val = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!val) errors.email = 'Email ID is required.';
    else if (!isValidEmail(val)) {
      errors.email = 'Enter a valid email address (e.g., student@kct.ac.in).';
    } else sanitizedData.email = val;
  }

  if (Object.prototype.hasOwnProperty.call(body, 'status')) {
    const val = typeof body.status === 'string' ? body.status.trim() : '';
    if (!ITEM_STATUSES.includes(val)) {
      errors.status = 'Status must be either Open or Returned.';
    } else {
      sanitizedData.status = val;
      sanitizedData.returnedAt = val === 'Returned' ? new Date() : null;
    }
  }

  return { errors, sanitizedData };
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = {
  validateItemPayload,
  isValidEmail,
  isValidPhone,
  isValidRollNo,
  isValidDate,
  escapeRegex,
};
