const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const ExcelJS = require('exceljs');
const createApp = require('../src/app');
const { validateMongoUri } = require('../src/config/db');
const { errorHandler } = require('../src/middleware/errorHandler');
const Admin = require('../src/models/Admin');
const { Item } = require('../src/models/Item');
const { signAdminToken, getJwtSecret } = require('../src/middleware/adminAuth');
const { buildReportsWorkbookBuffer, getExportFilename } = require('../src/utils/excelExport');
const {
  BREVO_API_URL,
  EMAIL_SUBJECTS,
  getBrevoConfig,
  buildFoundSubmissionContent,
  buildLostSubmissionContent,
  buildLostReturnContent,
  buildFoundReturnContent,
  dispatchTrackedEmail,
} = require('../src/utils/emailService');
const { hasValidImageMagicBytes } = require('../src/middleware/uploadImage');
const {
  validateItemPayload,
  isValidEmail,
  isValidPhone,
  isValidRollNo,
  escapeRegex,
} = require('../src/validators/itemValidator');

let server;
let baseUrl;

test.before(async () => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test-jwt-secret-key-for-campusfind';
  process.env.CLIENT_URL = 'http://127.0.0.1:5173,http://localhost:5173';
  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('validateMongoUri validates missing, placeholder, malformed, and valid URIs', () => {
  assert.throws(() => validateMongoUri(''), /MONGODB_URI is not defined/);
  assert.throws(() => validateMongoUri('PASTE_YOUR_MONGODB_ATLAS_URI_HERE'), /placeholder/);
  assert.throws(() => validateMongoUri('http://example.com'), /Invalid MONGODB_URI format/);
  assert.equal(
    validateMongoUri('mongodb+srv://user:pass@cluster0.test.mongodb.net/campusfind'),
    'mongodb+srv://user:pass@cluster0.test.mongodb.net/campusfind'
  );
  assert.equal(
    validateMongoUri('mongodb://127.0.0.1:27017/campusfind'),
    'mongodb://127.0.0.1:27017/campusfind'
  );
});

test('Validator accepts valid Lost item payload with full student contact details', () => {
  const { errors, sanitizedData } = validateItemPayload({
    itemName: '  KCT Student ID Card  ',
    type: 'Lost',
    category: 'ID Card',
    description: 'Blue lanyard with CSE 3rd year ID card lost near library.',
    location: 'Mahatma Gandhi Central Library',
    date: '2026-12-18',
    studentName: 'Arjun Kumar',
    rollNo: ' 22bcs045 ',
    department: 'CSE',
    year: '3rd Year',
    phone: '+91 98765 43210',
    email: ' ARJUN.CSE@KCT.AC.IN ',
  });

  assert.deepEqual(errors, {});
  assert.equal(sanitizedData.itemName, 'KCT Student ID Card');
  assert.equal(sanitizedData.rollNo, '22BCS045');
  assert.equal(sanitizedData.department, 'CSE');
  assert.equal(sanitizedData.year, '3rd Year');
  assert.equal(sanitizedData.phone, '+91 98765 43210');
  assert.equal(sanitizedData.email, 'arjun.cse@kct.ac.in');
});

test('Validator rejects invalid fields including rollNo, department, year, phone, email', () => {
  const { errors } = validateItemPayload({
    itemName: 'A',
    type: 'Unknown',
    category: 'Furniture',
    description: 'Short',
    location: '',
    date: '2099-01-01',
    studentName: '',
    rollNo: '!',
    department: 'INVALID',
    year: '10th Year',
    phone: '12345',
    email: 'not-an-email',
  });

  assert.ok(errors.itemName);
  assert.ok(errors.type);
  assert.ok(errors.category);
  assert.ok(errors.description);
  assert.ok(errors.location);
  assert.ok(errors.date);
  assert.ok(errors.studentName);
  assert.ok(errors.rollNo);
  assert.ok(errors.department);
  assert.ok(errors.year);
  assert.ok(errors.phone);
  assert.ok(errors.email);
});

test('Contact helpers validate email, phone, and roll number accurately', () => {
  assert.equal(isValidEmail('student@kct.ac.in'), true);
  assert.equal(isValidEmail('abc@invalid'), false);
  assert.equal(isValidPhone('+91 98765 43210'), true);
  assert.equal(isValidPhone('9876543210'), true);
  assert.equal(isValidPhone('12345'), false);
  assert.equal(isValidRollNo('22BCS045'), true);
  assert.equal(isValidRollNo('22/CS/045'), true);
  assert.equal(isValidRollNo('a'), false);
});

test('escapeRegex neutralizes regex metacharacters in search queries', () => {
  assert.equal(escapeRegex('iPhone (14)+?'), 'iPhone \\(14\\)\\+\\?');
});

test('Admin model hashes with bcrypt and omits passwordHash from JSON output', async () => {
  const hash = await bcrypt.hash('StrongPass@123', 10);
  const doc = new Admin({
    email: 'admin@kct.ac.in',
    passwordHash: hash,
    role: 'admin',
  });
  const json = doc.toJSON();

  assert.equal(json.email, 'admin@kct.ac.in');
  assert.equal(json.passwordHash, undefined);
  assert.equal(await bcrypt.compare('StrongPass@123', hash), true);
  assert.equal(await bcrypt.compare('WrongPass', hash), false);
});

test('GET /api/health returns 200 OK with database connection state', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  const body = await res.json();

  assert.equal(res.status, 200);
  assert.equal(body.success, true);
  assert.equal(body.service, 'CampusFind API');
  assert.ok(body.database);
  assert.equal(typeof body.database.readyState, 'number');
  assert.ok(['disconnected', 'connected', 'connecting', 'disconnecting'].includes(body.database.status));
});

test('CORS rejects disallowed origins with 403 and handles OPTIONS preflight', async () => {
  const badRes = await fetch(`${baseUrl}/api/health`, {
    headers: { Origin: 'https://malicious.example.com' },
  });
  const badBody = await badRes.json();

  assert.equal(badRes.status, 403);
  assert.equal(badBody.success, false);

  const preflightRes = await fetch(`${baseUrl}/api/items`, {
    method: 'OPTIONS',
    headers: {
      Origin: 'http://127.0.0.1:5173',
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'Content-Type, Authorization',
    },
  });
  assert.equal(preflightRes.status, 204);
  assert.equal(
    preflightRes.headers.get('access-control-allow-origin'),
    'http://127.0.0.1:5173'
  );
});

test('GET /api/items/:id rejects invalid ObjectId with 400', async () => {
  const res = await fetch(`${baseUrl}/api/items/not-a-valid-id`);
  const body = await res.json();

  assert.equal(res.status, 400);
  assert.equal(body.success, false);
});

test('POST /api/items returns 400 with field errors for invalid body', async () => {
  const res = await fetch(`${baseUrl}/api/items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ itemName: '' }),
  });
  const body = await res.json();

  assert.equal(res.status, 400);
  assert.equal(body.success, false);
  assert.ok(body.errors);
  assert.ok(body.errors.itemName);
  assert.ok(body.errors.rollNo);
  assert.ok(body.errors.department);
  assert.ok(body.errors.year);
  assert.ok(body.errors.phone);
  assert.ok(body.errors.email);
});

test('POST /api/items returns a privacy-safe confirmation for a new report', async () => {
  const originals = {
    findOne: Item.findOne,
    create: Item.create,
    findOneAndUpdate: Item.findOneAndUpdate,
    findByIdAndUpdate: Item.findByIdAndUpdate,
  };
  const originalBrevoApiKey = process.env.BREVO_API_KEY;
  const originalEmailFrom = process.env.EMAIL_FROM;
  const itemId = '507f1f77bcf86cd799439011';
  const idempotencyKey = 'private-test-idempotency-key';

  Item.findOne = () => ({ lean: async () => null });
  Item.create = async (data) => ({ _id: itemId, ...data });
  Item.findOneAndUpdate = async () => ({ _id: itemId });
  Item.findByIdAndUpdate = async () => ({ _id: itemId });

  const payload = {
    itemName: 'Campus ID Card',
    type: 'Lost',
    category: 'ID Card',
    description: 'Blue ID card lost near the central library.',
    location: 'Central Library',
    date: new Date().toISOString().slice(0, 10),
    studentName: 'PRIVATE STUDENT NAME',
    rollNo: '22BCS045',
    department: 'CSE',
    year: '3rd Year',
    phone: '9876543210',
    email: 'private.student@kct.ac.in',
    idempotencyKey,
  };

  try {
    process.env.BREVO_API_KEY = '';
    process.env.EMAIL_FROM = '';

    const res = await fetch(`${baseUrl}/api/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const body = await res.json();
    const serializedBody = JSON.stringify(body);

    assert.equal(res.status, 201);
    assert.equal(body.success, true);
    assert.equal(body.message, 'Lost item report submitted successfully.');
    assert.equal(body.data, undefined);
    assert.equal(body.emailDelivery.status, 'failed');
    assert.equal(body.emailDelivery.message, 'Report saved successfully, but email delivery failed.');
    assert.equal(body.emailDelivery.duplicatePrevented, false);
    assert.ok(!serializedBody.includes(payload.email));
    assert.ok(!serializedBody.includes(payload.phone));
    assert.ok(!serializedBody.includes(payload.studentName));
    assert.ok(!serializedBody.includes(payload.rollNo));
    assert.ok(!serializedBody.includes(idempotencyKey));
  } finally {
    Item.findOne = originals.findOne;
    Item.create = originals.create;
    Item.findOneAndUpdate = originals.findOneAndUpdate;
    Item.findByIdAndUpdate = originals.findByIdAndUpdate;
    if (originalBrevoApiKey === undefined) delete process.env.BREVO_API_KEY;
    else process.env.BREVO_API_KEY = originalBrevoApiKey;
    if (originalEmailFrom === undefined) delete process.env.EMAIL_FROM;
    else process.env.EMAIL_FROM = originalEmailFrom;
  }
});

test('POST /api/items returns a generic response for a duplicate idempotency key', async () => {
  const originalFindOne = Item.findOne;
  const idempotencyKey = 'another-students-idempotency-key';
  const existing = {
    _id: '507f1f77bcf86cd799439012',
    type: 'Found',
    studentName: 'ANOTHER PRIVATE STUDENT',
    rollNo: '22ECE123',
    phone: '9876543210',
    email: 'another.student@kct.ac.in',
    idempotencyKey,
    notifications: {
      submissionReceipt: { status: 'sent' },
    },
  };
  Item.findOne = () => ({ lean: async () => existing });

  try {
    const res = await fetch(`${baseUrl}/api/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idempotencyKey }),
    });
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.deepEqual(body, {
      success: true,
      message: 'Submission already received.',
    });
    assert.ok(!JSON.stringify(body).includes(existing.type));
    assert.ok(!JSON.stringify(body).includes(existing.email));
    assert.ok(!JSON.stringify(body).includes(existing.phone));
    assert.ok(!JSON.stringify(body).includes(existing.studentName));
    assert.ok(!JSON.stringify(body).includes(idempotencyKey));
  } finally {
    Item.findOne = originalFindOne;
  }
});

test('POST /api/items handles malformed JSON gracefully with 400', async () => {
  const res = await fetch(`${baseUrl}/api/items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{ bad json',
  });
  const body = await res.json();

  assert.equal(res.status, 400);
  assert.equal(body.success, false);
});

test('POST /api/items returns 413 when the JSON request body exceeds the size limit', async () => {
  const res = await fetch(`${baseUrl}/api/items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ details: 'x'.repeat(101 * 1024) }),
  });
  const body = await res.json();

  assert.equal(res.status, 413);
  assert.equal(body.success, false);
  assert.equal(body.message, 'Request body is too large.');
});

test('errorHandler preserves a valid HTTP status from middleware errors', () => {
  let statusCode;
  let responseBody;
  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(body) {
      responseBody = body;
      return this;
    },
  };

  errorHandler(Object.assign(new Error('Request rate limited.'), { status: 429 }), {}, res, () => {});

  assert.equal(statusCode, 429);
  assert.deepEqual(responseBody, {
    success: false,
    message: 'Request rate limited.',
  });
});

test('Unknown route returns 404 JSON response', async () => {
  const res = await fetch(`${baseUrl}/api/nonexistent`);
  const body = await res.json();

  assert.equal(res.status, 404);
  assert.equal(body.success, false);
});

test('POST /api/admin/login validates missing credentials with 400', async () => {
  const res = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: '', password: '' }),
  });
  const body = await res.json();

  assert.equal(res.status, 400);
  assert.equal(body.success, false);
});

test('GET /api/admin/me accepts valid JWT and rejects expired/tampered JWTs', async () => {
  const validToken = signAdminToken({
    _id: '507f1f77bcf86cd799439011',
    email: 'admin@kct.ac.in',
    role: 'admin',
  });

  const okRes = await fetch(`${baseUrl}/api/admin/me`, {
    headers: { Authorization: `Bearer ${validToken}` },
  });
  const okBody = await okRes.json();
  assert.equal(okRes.status, 200);
  assert.equal(okBody.data.admin.role, 'admin');
  assert.equal(okBody.data.admin.email, 'admin@kct.ac.in');

  const tamperedRes = await fetch(`${baseUrl}/api/admin/me`, {
    headers: { Authorization: `Bearer ${validToken}tampered` },
  });
  assert.equal(tamperedRes.status, 401);

  const expiredToken = jwt.sign(
    { sub: '507f1f77bcf86cd799439011', email: 'admin@kct.ac.in', role: 'admin' },
    getJwtSecret(),
    { expiresIn: -10 }
  );
  const expiredRes = await fetch(`${baseUrl}/api/admin/me`, {
    headers: { Authorization: `Bearer ${expiredToken}` },
  });
  const expiredBody = await expiredRes.json();
  assert.equal(expiredRes.status, 401);
  assert.match(expiredBody.message, /expired/i);
});

test('Protected admin routes reject unauthenticated requests with 401', async () => {
  const sampleId = '507f1f77bcf86cd799439011';

  const putRes = await fetch(`${baseUrl}/api/items/${sampleId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ itemName: 'Updated Name' }),
  });
  assert.equal(putRes.status, 401);

  const patchRes = await fetch(`${baseUrl}/api/items/${sampleId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'Returned' }),
  });
  assert.equal(patchRes.status, 401);

  const delRes = await fetch(`${baseUrl}/api/items/${sampleId}`, { method: 'DELETE' });
  assert.equal(delRes.status, 401);

  const listRes = await fetch(`${baseUrl}/api/items`);
  assert.equal(listRes.status, 401);

  const getOneRes = await fetch(`${baseUrl}/api/items/${sampleId}`);
  assert.equal(getOneRes.status, 401);

  const exportRes = await fetch(`${baseUrl}/api/items/export?type=all`);
  assert.equal(exportRes.status, 401);

  const imgRes = await fetch(`${baseUrl}/api/items/${sampleId}/image`);
  assert.equal(imgRes.status, 401);

  const linkRes = await fetch(`${baseUrl}/api/items/${sampleId}/link`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ linkedItemId: null }),
  });
  assert.equal(linkRes.status, 401);

  const retryRes = await fetch(`${baseUrl}/api/items/${sampleId}/notifications/retry`, {
    method: 'POST',
  });
  assert.equal(retryRes.status, 401);
});

test('Excel export generates valid .xlsx buffer with exact 12 bold headers and rows', async () => {
  const sampleItems = [
    {
      _id: '507f1f77bcf86cd799439011',
      studentName: 'Arjun Kumar',
      phone: '9876543210',
      email: 'arjun@kct.ac.in',
      type: 'Lost',
      itemName: 'Blue Wallet',
      category: 'Wallet',
      description: 'Leather wallet lost near library',
      location: 'Central Library',
      date: new Date('2026-12-20'),
      createdAt: new Date('2026-12-21'),
      status: 'Open',
    },
  ];

  assert.equal(getExportFilename('all'), 'CampusFind_All_Reports.xlsx');
  assert.equal(getExportFilename('Lost'), 'CampusFind_Lost_Reports.xlsx');
  assert.equal(getExportFilename('Found'), 'CampusFind_Found_Reports.xlsx');

  const buffer = await buildReportsWorkbookBuffer(sampleItems, 'Lost');
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer);

  const ws = wb.getWorksheet('Lost Reports');
  assert.ok(ws);
  const headers = ws.getRow(1).values.slice(1);
  assert.deepEqual(headers, [
    'Report ID',
    'Student Name',
    'Contact Number',
    'Email ID',
    'Report Type (Lost/Found)',
    'Item Name',
    'Category',
    'Description',
    'Location',
    'Date Lost / Date Found',
    'Submission Date',
    'Report Status',
  ]);
  assert.equal(ws.getRow(1).getCell(1).font.bold, true);
  assert.equal(ws.getRow(2).getCell(2).value, 'Arjun Kumar');
  assert.equal(ws.getRow(2).getCell(6).value, 'Blue Wallet');
});

test('Found & Lost submission email templates include exact subjects, status, and HTML escaping', () => {
  assert.equal(EMAIL_SUBJECTS.FOUND_SUBMISSION, 'CampusFind | Found Item Submission Receipt');
  assert.equal(EMAIL_SUBJECTS.LOST_SUBMISSION, 'CampusFind | Lost Item Submission Receipt');

  const found = buildFoundSubmissionContent({
    _id: '507f1f77bcf86cd799439011',
    studentName: 'Karthik <script>alert(1)</script>',
    itemName: 'Silver Keys',
    location: 'Central Library',
    createdAt: new Date('2026-12-27T10:00:00Z'),
  });
  assert.ok(found.html.includes('Found – Awaiting Admin Handover'));
  assert.ok(found.html.includes('CampusFind Admin Office'));
  assert.ok(found.text.includes('Found – Awaiting Admin Handover'));
  assert.ok(!found.html.includes('<script>alert(1)</script>'));

  const lost = buildLostSubmissionContent({
    _id: '507f1f77bcf86cd799439012',
    studentName: 'Arjun',
    itemName: 'HP Charger',
    location: 'C-Block',
    createdAt: new Date('2026-12-27T10:00:00Z'),
  });
  assert.ok(lost.html.includes('Searching'));
  assert.ok(lost.text.includes('Searching'));
  assert.ok(!lost.text.includes('Returned Successfully'));
});

test('Return email templates include Returned Successfully and protect owner privacy', () => {
  assert.equal(
    EMAIL_SUBJECTS.OWNER_RETURN,
    'CampusFind | Your Lost Item Has Been Successfully Returned'
  );
  assert.equal(
    EMAIL_SUBJECTS.FINDER_RETURN,
    'CampusFind | The Item You Reported Has Been Successfully Returned'
  );

  const ownerMail = buildLostReturnContent({
    _id: '507f1f77bcf86cd799439012',
    studentName: 'Arjun Kumar',
    itemName: 'HP Charger',
    location: 'C-Block',
    returnedAt: new Date('2026-12-27T12:00:00Z'),
  });
  assert.ok(ownerMail.html.includes('Returned Successfully'));
  assert.ok(ownerMail.text.includes('Arjun Kumar'));

  const finderMail = buildFoundReturnContent({
    _id: '507f1f77bcf86cd799439011',
    studentName: 'Divya S',
    itemName: 'HP Charger',
    location: 'C-Block',
    returnedAt: new Date('2026-12-27T12:00:00Z'),
  });
  assert.ok(finderMail.html.includes('Returned Successfully'));
  assert.ok(finderMail.text.includes('Divya S'));
  // Privacy check: finder email must never contain owner's name or private info
  assert.ok(!finderMail.html.includes('Arjun Kumar'));
  assert.ok(!finderMail.text.includes('Arjun Kumar'));
});

test('Image upload middleware rejects >400KB, unsupported formats, and spoofed magic bytes', async () => {
  assert.equal(hasValidImageMagicBytes(Buffer.from([0xff, 0xd8, 0xff, 0xe0])), true);
  assert.equal(hasValidImageMagicBytes(Buffer.from([0x89, 0x50, 0x4e, 0x47])), true);
  assert.equal(hasValidImageMagicBytes(Buffer.from('not an image')), false);

  // Oversized (>400 KB) PNG
  const bigForm = new FormData();
  const bigPng = new Blob([Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.alloc(410 * 1024)])], {
    type: 'image/png',
  });
  bigForm.append('image', bigPng, 'large.png');
  const bigRes = await fetch(`${baseUrl}/api/items`, { method: 'POST', body: bigForm });
  assert.equal(bigRes.status, 400);

  // Unsupported format (.gif)
  const gifForm = new FormData();
  gifForm.append('image', new Blob([Buffer.from('GIF89a')], { type: 'image/gif' }), 'anim.gif');
  const gifRes = await fetch(`${baseUrl}/api/items`, { method: 'POST', body: gifForm });
  assert.equal(gifRes.status, 400);

  // Spoofed .png with invalid magic bytes
  const spoofForm = new FormData();
  spoofForm.append('image', new Blob([Buffer.from('fake-png-content')], { type: 'image/png' }), 'fake.png');
  const spoofRes = await fetch(`${baseUrl}/api/items`, { method: 'POST', body: spoofForm });
  assert.equal(spoofRes.status, 400);
});

test('getBrevoConfig validates API key and sender email safely', () => {
  const prevKey = process.env.BREVO_API_KEY;
  const prevFrom = process.env.EMAIL_FROM;
  const prevName = process.env.EMAIL_FROM_NAME;

  try {
    process.env.BREVO_API_KEY = '';
    process.env.EMAIL_FROM = '';
    assert.equal(getBrevoConfig().configured, false);
    assert.match(getBrevoConfig().missingReason, /BREVO_API_KEY/);

    process.env.BREVO_API_KEY = 'xkeysib-test-key';
    process.env.EMAIL_FROM = 'not-an-email';
    assert.equal(getBrevoConfig().configured, false);
    assert.match(getBrevoConfig().missingReason, /EMAIL_FROM/);

    process.env.EMAIL_FROM = 'campusfind@kct.ac.in';
    process.env.EMAIL_FROM_NAME = 'CampusFind';
    const cfg = getBrevoConfig();
    assert.equal(cfg.configured, true);
    assert.equal(cfg.fromEmail, 'campusfind@kct.ac.in');
    assert.equal(cfg.fromName, 'CampusFind');
  } finally {
    process.env.BREVO_API_KEY = prevKey;
    process.env.EMAIL_FROM = prevFrom;
    process.env.EMAIL_FROM_NAME = prevName;
  }
});

test('Brevo dispatchTrackedEmail handles success, duplicate prevention, failure, and retry', async () => {
  const prevKey = process.env.BREVO_API_KEY;
  const prevFrom = process.env.EMAIL_FROM;
  const prevName = process.env.EMAIL_FROM_NAME;
  const origFindOneAndUpdate = Item.findOneAndUpdate;
  const origFindByIdAndUpdate = Item.findByIdAndUpdate;

  const state = { status: 'pending', error: null };
  const updates = [];
  let fetchCalls = 0;

  process.env.BREVO_API_KEY = 'xkeysib-secret-test-key';
  process.env.EMAIL_FROM = 'noreply@kct.ac.in';
  process.env.EMAIL_FROM_NAME = 'CampusFind';

  Item.findOneAndUpdate = async (query) => {
    if (query['notifications.submissionReceipt.status']?.$ne === 'sent' && state.status === 'sent') {
      return null;
    }
    state.status = 'pending';
    return { _id: query._id };
  };
  Item.findByIdAndUpdate = async (_id, update) => {
    const entry = update.$set['notifications.submissionReceipt'];
    if (entry) {
      state.status = entry.status;
      state.error = entry.error;
    }
    updates.push(update.$set);
    return { _id };
  };

  const sampleItem = {
    _id: '507f1f77bcf86cd799439011',
    studentName: 'Arjun Kumar',
    email: 'arjun@kct.ac.in',
    itemName: 'Laptop',
    location: 'C-Block',
    createdAt: new Date('2026-12-27T10:00:00Z'),
  };
  const content = buildLostSubmissionContent(sampleItem);

  try {
    // 1. Simulate Brevo failure -> records failed, never exposes API key
    const failResult = await dispatchTrackedEmail({
      item: sampleItem,
      notificationKey: 'submissionReceipt',
      content,
      syncLegacyFlags: true,
      fetchImpl: async (url, opts) => {
        fetchCalls += 1;
        assert.equal(url, BREVO_API_URL);
        assert.equal(opts.headers['api-key'], 'xkeysib-secret-test-key');
        return {
          ok: false,
          status: 401,
          json: async () => ({ message: 'Key not found' }),
        };
      },
    });
    assert.equal(failResult.sent, false);
    assert.equal(failResult.status, 'failed');
    assert.equal(state.status, 'failed');
    assert.ok(!String(state.error).includes('xkeysib-secret-test-key'));

    // 2. Retry succeeds -> records sent
    const okResult = await dispatchTrackedEmail({
      item: sampleItem,
      notificationKey: 'submissionReceipt',
      content,
      syncLegacyFlags: true,
      fetchImpl: async (_url, opts) => {
        fetchCalls += 1;
        const payload = JSON.parse(opts.body);
        assert.equal(payload.sender.email, 'noreply@kct.ac.in');
        assert.equal(payload.sender.name, 'CampusFind');
        assert.equal(payload.to[0].email, 'arjun@kct.ac.in');
        assert.equal(payload.subject, EMAIL_SUBJECTS.LOST_SUBMISSION);
        assert.ok(payload.htmlContent.includes('Searching'));
        assert.ok(payload.textContent.includes('Searching'));
        return {
          ok: true,
          status: 201,
          json: async () => ({ messageId: '<brevo-msg-123>' }),
        };
      },
    });
    assert.equal(okResult.sent, true);
    assert.equal(okResult.status, 'sent');
    assert.equal(okResult.messageId, '<brevo-msg-123>');
    assert.equal(state.status, 'sent');
    assert.equal(fetchCalls, 2);

    // 3. Subsequent retry is blocked -> no duplicate email sent
    const dupResult = await dispatchTrackedEmail({
      item: sampleItem,
      notificationKey: 'submissionReceipt',
      content,
      syncLegacyFlags: true,
      fetchImpl: async () => {
        fetchCalls += 1;
        throw new Error('Should not have called Brevo for already-sent notification');
      },
    });
    assert.equal(dupResult.duplicatePrevented, true);
    assert.equal(fetchCalls, 2);
  } finally {
    Item.findOneAndUpdate = origFindOneAndUpdate;
    Item.findByIdAndUpdate = origFindByIdAndUpdate;
    process.env.BREVO_API_KEY = prevKey;
    process.env.EMAIL_FROM = prevFrom;
    process.env.EMAIL_FROM_NAME = prevName;
  }
});
