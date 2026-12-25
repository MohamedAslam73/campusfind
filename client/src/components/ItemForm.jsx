import { useEffect, useRef, useState } from 'react';
import { Send, Save, AlertCircle, ImagePlus, Trash2, RefreshCw } from 'lucide-react';
import {
  ITEM_CATEGORIES,
  KCT_DEPARTMENTS,
  STUDY_YEARS,
  KCT_LOCATIONS_HINT,
  toInputDateValue,
} from '../constants/categories';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^[+]?[\d\s\-()]{10,15}$/;
const ROLL_NO_REGEX = /^[A-Z0-9\-/]{4,20}$/i;

const MAX_IMAGE_BYTES = 400 * 1024; // 400 KB
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png'];
const ALLOWED_IMAGE_EXTS = /\.(jpg|jpeg|png)$/i;

function validateClientForm(values) {
  const errors = {};

  if (!values.itemName.trim()) errors.itemName = 'Item name is required.';
  else if (values.itemName.trim().length < 2) {
    errors.itemName = 'Item name must be at least 2 characters.';
  }

  if (!ITEM_CATEGORIES.includes(values.category)) {
    errors.category = 'Please select a valid category.';
  }

  if (!values.description.trim()) errors.description = 'Description is required.';
  else if (values.description.trim().length < 10) {
    errors.description = 'Please write at least 10 characters so others can identify it.';
  }

  if (!values.location.trim()) errors.location = 'Location is required.';

  if (!values.date) errors.date = 'Date is required.';
  else {
    const picked = new Date(values.date);
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    if (Number.isNaN(picked.getTime()) || picked > tomorrow) {
      errors.date = 'Please choose a valid date (not in the future).';
    }
  }

  if (!values.studentName.trim()) errors.studentName = 'Student name is required.';
  else if (values.studentName.trim().length < 2) {
    errors.studentName = 'Student name must be at least 2 characters.';
  }

  const rollNo = values.rollNo.trim();
  if (!rollNo) errors.rollNo = 'Roll number is required.';
  else if (!ROLL_NO_REGEX.test(rollNo)) {
    errors.rollNo = 'Enter a valid roll number (e.g., 22BCS045).';
  }

  if (!KCT_DEPARTMENTS.includes(values.department)) {
    errors.department = 'Please select your department.';
  }

  if (!STUDY_YEARS.includes(values.year)) {
    errors.year = 'Please select your year of study.';
  }

  const phone = values.phone.trim();
  const digits = phone.replace(/\D/g, '');
  if (!phone) errors.phone = 'Contact phone number is required.';
  else if (!PHONE_REGEX.test(phone) || digits.length < 10 || digits.length > 15) {
    errors.phone = 'Enter a valid 10-digit phone number.';
  }

  const email = values.email.trim();
  if (!email) errors.email = 'Email ID is required.';
  else if (!EMAIL_REGEX.test(email)) {
    errors.email = 'Enter a valid email address (e.g., student@kct.ac.in).';
  }

  return errors;
}

export default function ItemForm({
  mode = 'create',
  defaultType = 'Lost',
  initialValues = null,
  submitting = false,
  serverErrors = null,
  onSubmit,
  onCancel,
}) {
  const fileInputRef = useRef(null);

  const buildState = (source) => ({
    itemName: source?.itemName || '',
    type: source?.type || defaultType,
    category: source?.category || '',
    description: source?.description || '',
    location: source?.location || '',
    date: toInputDateValue(source?.date),
    studentName: source?.studentName || '',
    rollNo: source?.rollNo || '',
    department: source?.department || '',
    year: source?.year || '',
    phone: source?.phone || '',
    email: source?.email || '',
    status: source?.status || 'Open',
  });

  const [values, setValues] = useState(() => buildState(initialValues));
  const [errors, setErrors] = useState({});
  const [imageFile, setImageFile] = useState(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState('');

  useEffect(() => {
    if (initialValues) {
      setValues(buildState(initialValues));
    } else {
      setValues((prev) => ({ ...prev, type: defaultType }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialValues, defaultType]);

  useEffect(() => {
    if (serverErrors && typeof serverErrors === 'object') {
      setErrors((prev) => ({ ...prev, ...serverErrors }));
    }
  }, [serverErrors]);

  useEffect(() => {
    return () => {
      if (imagePreviewUrl) {
        URL.revokeObjectURL(imagePreviewUrl);
      }
    };
  }, [imagePreviewUrl]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({
      ...prev,
      [name]: name === 'rollNo' ? value.toUpperCase() : value,
    }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const clearImage = () => {
    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    setImageFile(null);
    setImagePreviewUrl('');
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (errors.image) {
      setErrors((prev) => ({ ...prev, image: undefined }));
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validType =
      ALLOWED_IMAGE_TYPES.includes(file.type) && ALLOWED_IMAGE_EXTS.test(file.name);
    if (!validType) {
      if (fileInputRef.current) fileInputRef.current.value = '';
      setErrors((prev) => ({
        ...prev,
        image: 'Unsupported format. Please select a JPG, JPEG, or PNG image.',
      }));
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      if (fileInputRef.current) fileInputRef.current.value = '';
      setErrors((prev) => ({
        ...prev,
        image: `Image is ${(file.size / 1024).toFixed(1)} KB. Maximum allowed size is 400 KB.`,
      }));
      return;
    }

    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    setImageFile(file);
    setImagePreviewUrl(URL.createObjectURL(file));
    setErrors((prev) => ({ ...prev, image: undefined }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const validationErrors = validateClientForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors((prev) => ({ ...prev, ...validationErrors }));
      return;
    }

    const payload = {
      itemName: values.itemName.trim(),
      type: values.type,
      category: values.category,
      description: values.description.trim(),
      location: values.location.trim(),
      date: values.date,
      studentName: values.studentName.trim(),
      rollNo: values.rollNo.trim().toUpperCase(),
      department: values.department,
      year: values.year,
      phone: values.phone.trim(),
      email: values.email.trim().toLowerCase(),
    };

    if (mode === 'edit') {
      payload.status = values.status;
      onSubmit(payload);
      return;
    }

    onSubmit(payload, imageFile);
  };

  const isLost = values.type === 'Lost';
  const maxDate = new Date().toISOString().split('T')[0];

  return (
    <form className="item-form" onSubmit={handleSubmit} noValidate>
      <div className="form-section-heading">Item Details</div>

      {mode === 'edit' && (
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="type">Report Type *</label>
            <select id="type" name="type" value={values.type} onChange={handleChange}>
              <option value="Lost">Lost</option>
              <option value="Found">Found</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="status">Current Status *</label>
            <select id="status" name="status" value={values.status} onChange={handleChange}>
              <option value="Open">Open</option>
              <option value="Returned">Returned</option>
            </select>
          </div>
        </div>
      )}

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="itemName">Item Name *</label>
          <input
            id="itemName"
            name="itemName"
            type="text"
            placeholder={isLost ? 'e.g., Blue HP Laptop Charger' : 'e.g., KCT Student ID Card'}
            value={values.itemName}
            onChange={handleChange}
            className={errors.itemName ? 'input-error' : ''}
            maxLength={100}
          />
          {errors.itemName && (
            <span className="field-error">
              <AlertCircle size={13} /> {errors.itemName}
            </span>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="category">Item Category *</label>
          <select
            id="category"
            name="category"
            value={values.category}
            onChange={handleChange}
            className={errors.category ? 'input-error' : ''}
          >
            <option value="">Select a category</option>
            {ITEM_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          {errors.category && (
            <span className="field-error">
              <AlertCircle size={13} /> {errors.category}
            </span>
          )}
        </div>
      </div>

      <div className="form-group">
        <label htmlFor="description">Description *</label>
        <textarea
          id="description"
          name="description"
          rows={4}
          placeholder={
            isLost
              ? 'Include identifying details like colour, brand, stickers, or marks...'
              : 'Describe the found item clearly so the rightful owner can identify it...'
          }
          value={values.description}
          onChange={handleChange}
          className={errors.description ? 'input-error' : ''}
          maxLength={1000}
        />
        <div className="field-meta">
          {errors.description ? (
            <span className="field-error">
              <AlertCircle size={13} /> {errors.description}
            </span>
          ) : (
            <span className="field-hint">At least 10 characters recommended.</span>
          )}
          <span className="char-count">{values.description.length}/1000</span>
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="location">Location {isLost ? 'Lost' : 'Found'} *</label>
          <input
            id="location"
            name="location"
            type="text"
            list="kct-locations"
            placeholder="e.g., Central Library, C-Block, Kore Canteen"
            value={values.location}
            onChange={handleChange}
            className={errors.location ? 'input-error' : ''}
            maxLength={150}
          />
          <datalist id="kct-locations">
            {KCT_LOCATIONS_HINT.map((loc) => (
              <option key={loc} value={loc} />
            ))}
          </datalist>
          {errors.location && (
            <span className="field-error">
              <AlertCircle size={13} /> {errors.location}
            </span>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="date">Date {isLost ? 'Lost' : 'Found'} *</label>
          <input
            id="date"
            name="date"
            type="date"
            max={maxDate}
            value={values.date}
            onChange={handleChange}
            className={errors.date ? 'input-error' : ''}
          />
          {errors.date && (
            <span className="field-error">
              <AlertCircle size={13} /> {errors.date}
            </span>
          )}
        </div>
      </div>

      {mode === 'create' && (
        <div className="form-group">
          <label htmlFor="item-image">Item Image (Optional — JPG, JPEG, PNG • Max 400 KB)</label>
          <input
            ref={fileInputRef}
            id="item-image"
            name="image"
            type="file"
            accept=".jpg,.jpeg,.png,image/jpeg,image/png"
            onChange={handleImageChange}
            className="sr-only"
          />

          {!imagePreviewUrl ? (
            <label
              htmlFor="item-image"
              className={`image-upload-box ${errors.image ? 'input-error' : ''}`}
            >
              <ImagePlus size={22} />
              <span>Click to upload an item photo (optional)</span>
              <small>JPG, JPEG, or PNG up to 400 KB</small>
            </label>
          ) : (
            <div className="image-preview-card">
              <img src={imagePreviewUrl} alt="Selected item preview" className="image-preview-img" />
              <div className="image-preview-meta">
                <p className="image-preview-name">{imageFile?.name}</p>
                <p className="image-preview-size">
                  {imageFile ? `${(imageFile.size / 1024).toFixed(1)} KB` : ''}
                </p>
                <div className="image-preview-actions">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <RefreshCw size={14} />
                    Replace
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger-outline btn-sm"
                    onClick={clearImage}
                  >
                    <Trash2 size={14} />
                    Remove
                  </button>
                </div>
              </div>
            </div>
          )}

          {errors.image && (
            <span className="field-error">
              <AlertCircle size={13} /> {errors.image}
            </span>
          )}
        </div>
      )}

      <div className="form-section-heading form-section-divider">
        Student &amp; Contact Details
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="studentName">Student Name *</label>
          <input
            id="studentName"
            name="studentName"
            type="text"
            placeholder="Enter your full name"
            value={values.studentName}
            onChange={handleChange}
            className={errors.studentName ? 'input-error' : ''}
            maxLength={80}
          />
          {errors.studentName && (
            <span className="field-error">
              <AlertCircle size={13} /> {errors.studentName}
            </span>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="rollNo">Roll Number *</label>
          <input
            id="rollNo"
            name="rollNo"
            type="text"
            placeholder="e.g., 22BCS045"
            value={values.rollNo}
            onChange={handleChange}
            className={errors.rollNo ? 'input-error' : ''}
            maxLength={20}
          />
          {errors.rollNo && (
            <span className="field-error">
              <AlertCircle size={13} /> {errors.rollNo}
            </span>
          )}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="department">Department *</label>
          <select
            id="department"
            name="department"
            value={values.department}
            onChange={handleChange}
            className={errors.department ? 'input-error' : ''}
          >
            <option value="">Select department</option>
            {KCT_DEPARTMENTS.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
          {errors.department && (
            <span className="field-error">
              <AlertCircle size={13} /> {errors.department}
            </span>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="year">Year *</label>
          <select
            id="year"
            name="year"
            value={values.year}
            onChange={handleChange}
            className={errors.year ? 'input-error' : ''}
          >
            <option value="">Select year</option>
            {STUDY_YEARS.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>
          {errors.year && (
            <span className="field-error">
              <AlertCircle size={13} /> {errors.year}
            </span>
          )}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="phone">Contact Number *</label>
          <input
            id="phone"
            name="phone"
            type="tel"
            placeholder="e.g., 9876543210"
            value={values.phone}
            onChange={handleChange}
            className={errors.phone ? 'input-error' : ''}
            maxLength={20}
          />
          {errors.phone && (
            <span className="field-error">
              <AlertCircle size={13} /> {errors.phone}
            </span>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="email">Email ID *</label>
          <input
            id="email"
            name="email"
            type="email"
            placeholder="e.g., student@kct.ac.in"
            value={values.email}
            onChange={handleChange}
            className={errors.email ? 'input-error' : ''}
            maxLength={120}
          />
          {errors.email && (
            <span className="field-error">
              <AlertCircle size={13} /> {errors.email}
            </span>
          )}
        </div>
      </div>

      <div className="form-actions">
        {onCancel && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onCancel}
            disabled={submitting}
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          className={`btn btn-lg ${
            mode === 'edit' ? 'btn-primary' : isLost ? 'btn-lost' : 'btn-found'
          }`}
          disabled={submitting}
        >
          {mode === 'edit' ? <Save size={18} /> : <Send size={18} />}
          {submitting
            ? mode === 'edit'
              ? 'Saving Changes...'
              : 'Submitting Report...'
            : mode === 'edit'
              ? 'Save Changes'
              : `Submit ${values.type} Report`}
        </button>
      </div>
    </form>
  );
}
