const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_key_for_automated_suite';
process.env.MONGODB_URI =
  process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/smart_lost_and_found_test';

const app = require('../app');
const User = require('../models/User');
const Item = require('../models/Item');
const Claim = require('../models/Claim');
const Notification = require('../models/Notification');

let server;
let baseUrl;
let userToken;
let secondUserToken;
let adminToken;
let lostItemId;
let foundItemId;
let claimId;
let rejectClaimId;

test.before(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  await Promise.all([
    User.deleteMany({}),
    Item.deleteMany({}),
    Claim.deleteMany({}),
    Notification.deleteMany({}),
  ]);

  const adminHash = await bcrypt.hash('Admin@1234', 10);
  await User.create({
    name: 'Test Admin',
    email: 'admin.test@campus.edu',
    passwordHash: adminHash,
    role: 'admin',
  });

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}/api`;
});

test.after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  await new Promise((resolve) => server.close(resolve));
});

test('1. Successful user registration', async () => {
  const res = await fetch(`${baseUrl}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Student One',
      email: 'student1@campus.edu',
      password: 'Password123',
      confirmPassword: 'Password123',
      phone: '9876543210',
    }),
  });
  const data = await res.json();
  assert.equal(res.status, 201);
  assert.equal(data.success, true);
  assert.ok(data.token);
  userToken = data.token;
});

test('2. Duplicate email registration returns 409', async () => {
  const res = await fetch(`${baseUrl}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Duplicate Student',
      email: 'student1@campus.edu',
      password: 'Password123',
      confirmPassword: 'Password123',
    }),
  });
  const data = await res.json();
  assert.equal(res.status, 409);
  assert.equal(data.success, false);
});

test('3. Successful login (user & admin)', async () => {
  // Register second user for cross-user claim tests
  const reg2 = await fetch(`${baseUrl}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Student Two',
      email: 'student2@campus.edu',
      password: 'Password123',
      confirmPassword: 'Password123',
    }),
  });
  secondUserToken = (await reg2.json()).token;

  const res = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'admin.test@campus.edu',
      password: 'Admin@1234',
    }),
  });
  const data = await res.json();
  assert.equal(res.status, 200);
  assert.equal(data.user.role, 'admin');
  adminToken = data.token;
});

test('4. Invalid login credentials return 401', async () => {
  const res = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'student1@campus.edu',
      password: 'WrongPassword!',
    }),
  });
  assert.equal(res.status, 401);
});

test('5. Lost item submission', async () => {
  const res = await fetch(`${baseUrl}/items`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${userToken}`,
    },
    body: JSON.stringify({
      title: 'Black Wildcraft Backpack',
      category: 'Bags',
      reportType: 'lost',
      description: 'Black Wildcraft backpack with blue keychain left at central library.',
      dateOfIncident: new Date().toISOString(),
      locationName: 'Central Library 2nd Floor',
      identifyingCharacteristics: 'Contains Casio calculator inside',
    }),
  });
  const data = await res.json();
  assert.equal(res.status, 201);
  assert.equal(data.item.reportType, 'lost');
  lostItemId = data.item._id;
});

test('6 & 7. Found item submission with image upload and privacy check', async () => {
  // Minimal 1x1 PNG buffer
  const pngBuffer = Buffer.from(
    '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
    'hex'
  );
  const form = new FormData();
  form.append('title', 'Black Backpack with Blue Keychain');
  form.append('category', 'Bags');
  form.append('reportType', 'found');
  form.append('description', 'Found a black Wildcraft backpack at central library study area.');
  form.append('dateOfIncident', new Date().toISOString());
  form.append('locationName', 'Central Library 2nd Floor');
  form.append('identifyingCharacteristics', 'Secret: Casio fx-991EX inside');
  form.append('image', new Blob([pngBuffer], { type: 'image/png' }), 'backpack.png');

  const res = await fetch(`${baseUrl}/items`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${secondUserToken}` },
    body: form,
  });
  const data = await res.json();
  assert.equal(res.status, 201);
  assert.ok(data.item.image.startsWith('/uploads/'));
  foundItemId = data.item._id;

  // Verify public viewer cannot see private identifyingCharacteristics on found item
  const publicRes = await fetch(`${baseUrl}/items/${foundItemId}`);
  const publicData = await publicRes.json();
  assert.equal(publicRes.status, 200);
  assert.equal(publicData.item.identifyingCharacteristics, undefined);
});

test('8. Item search (?q=Backpack)', async () => {
  const res = await fetch(`${baseUrl}/items?q=Backpack`);
  const data = await res.json();
  assert.equal(res.status, 200);
  assert.ok(data.items.length >= 2);
});

test('9. Category filtering (?category=Bags)', async () => {
  const res = await fetch(`${baseUrl}/items?category=Bags`);
  const data = await res.json();
  assert.equal(res.status, 200);
  assert.ok(data.items.every((i) => i.category === 'Bags'));
});

test('10. Rule-based matching suggestions', async () => {
  const res = await fetch(`${baseUrl}/matches/${lostItemId}`);
  const data = await res.json();
  assert.equal(res.status, 200);
  assert.equal(data.method, 'rule-based');
  assert.ok(data.matches.length >= 1);
  assert.ok(data.matches[0].score >= 50);
  assert.ok(Array.isArray(data.matches[0].reasons));
});

test('11. Claim submission', async () => {
  const res = await fetch(`${baseUrl}/claims`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${userToken}`,
    },
    body: JSON.stringify({
      itemId: foundItemId,
      ownershipDescription: 'This is my black Wildcraft backpack with blue keychain.',
      privateProof: 'It has my Casio fx-991EX calculator inside the front pocket.',
    }),
  });
  const data = await res.json();
  assert.equal(res.status, 201);
  assert.equal(data.claim.status, 'pending');
  claimId = data.claim._id;
});

test('14. Unauthorized admin access returns 403', async () => {
  const res = await fetch(`${baseUrl}/admin/dashboard`, {
    headers: { Authorization: `Bearer ${userToken}` },
  });
  assert.equal(res.status, 403);
});

test('12 & 15. Claim approval with handover updates item status to returned', async () => {
  const res = await fetch(`${baseUrl}/claims/${claimId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      status: 'approved',
      adminRemarks: 'Verified calculator and keychain.',
      handoverConfirmed: true,
    }),
  });
  const data = await res.json();
  assert.equal(res.status, 200);
  assert.equal(data.claim.status, 'approved');

  const itemRes = await fetch(`${baseUrl}/items/${foundItemId}`);
  const itemData = await itemRes.json();
  assert.equal(itemData.item.status, 'returned');
});

test('13. Claim rejection', async () => {
  // Student two submits a claim on lostItemId, admin rejects it
  const cRes = await fetch(`${baseUrl}/claims`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${secondUserToken}`,
    },
    body: JSON.stringify({
      itemId: lostItemId,
      ownershipDescription: 'Claiming this lost item for rejection test.',
      privateProof: 'Test proof',
    }),
  });
  rejectClaimId = (await cRes.json()).claim._id;

  const res = await fetch(`${baseUrl}/claims/${rejectClaimId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      status: 'rejected',
      adminRemarks: 'Proof did not match.',
    }),
  });
  const data = await res.json();
  assert.equal(res.status, 200);
  assert.equal(data.claim.status, 'rejected');
});

test('16. Notification functionality (list & mark read)', async () => {
  const res = await fetch(`${baseUrl}/notifications`, {
    headers: { Authorization: `Bearer ${userToken}` },
  });
  const data = await res.json();
  assert.equal(res.status, 200);
  assert.ok(data.notifications.length >= 1);
  assert.ok(data.unreadCount >= 1);

  const firstId = data.notifications[0]._id;
  const readRes = await fetch(`${baseUrl}/notifications/${firstId}/read`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${userToken}` },
  });
  const readData = await readRes.json();
  assert.equal(readRes.status, 200);
  assert.equal(readData.notification.isRead, true);
});

test('17. Short password registration returns 400 (TC03)', async () => {
  const res = await fetch(`${baseUrl}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Short Pass',
      email: 'short@campus.edu',
      password: '12345',
      confirmPassword: '12345',
    }),
  });
  assert.equal(res.status, 400);
});

test('18. Protected route without token returns 401 (TC06)', async () => {
  const res = await fetch(`${baseUrl}/auth/me`);
  assert.equal(res.status, 401);
});

test('19. Non-image upload rejected with 400 (TC11)', async () => {
  const form = new FormData();
  form.append('title', 'Text File Upload Test');
  form.append('category', 'Other');
  form.append('reportType', 'lost');
  form.append('description', 'Testing rejection of non-image file upload.');
  form.append('dateOfIncident', new Date().toISOString());
  form.append('locationName', 'Library');
  form.append('image', new Blob(['hello world'], { type: 'text/plain' }), 'notes.txt');

  const res = await fetch(`${baseUrl}/items`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${userToken}` },
    body: form,
  });
  assert.equal(res.status, 400);
});

test('20. Claim own report returns 400 and duplicate claim returns 409 (TC18 & TC19)', async () => {
  const ownRes = await fetch(`${baseUrl}/claims`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${userToken}`,
    },
    body: JSON.stringify({
      itemId: lostItemId,
      ownershipDescription: 'Attempting to claim my own item report.',
    }),
  });
  assert.equal(ownRes.status, 400);

  // Student 2 submits active claim on lostItemId, then tries duplicate
  const firstRes = await fetch(`${baseUrl}/claims`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${secondUserToken}`,
    },
    body: JSON.stringify({
      itemId: lostItemId,
      ownershipDescription: 'First active claim on this report.',
    }),
  });
  assert.equal(firstRes.status, 201);

  const dupRes = await fetch(`${baseUrl}/claims`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${secondUserToken}`,
    },
    body: JSON.stringify({
      itemId: lostItemId,
      ownershipDescription: 'Duplicate active claim on same report.',
    }),
  });
  assert.equal(dupRes.status, 409);
});

test('21. Admin disables user and moderates report (TC23 & TC24)', async () => {
  const usersRes = await fetch(`${baseUrl}/admin/users`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const usersData = await usersRes.json();
  const student2 = usersData.users.find((u) => u.email === 'student2@campus.edu');
  assert.ok(student2);

  const toggleRes = await fetch(`${baseUrl}/admin/users/${student2._id}/toggle-status`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(toggleRes.status, 200);

  const blockedRes = await fetch(`${baseUrl}/auth/me`, {
    headers: { Authorization: `Bearer ${secondUserToken}` },
  });
  assert.equal(blockedRes.status, 401);

  const modRes = await fetch(`${baseUrl}/admin/items/${lostItemId}/moderate`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ status: 'removed' }),
  });
  assert.equal(modRes.status, 200);
});
