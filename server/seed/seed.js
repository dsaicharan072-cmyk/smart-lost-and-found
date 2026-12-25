require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('../models/User');
const Item = require('../models/Item');
const Claim = require('../models/Claim');
const Notification = require('../models/Notification');
const Category = require('../models/Category');

const DEFAULT_CATEGORIES = [
  { name: 'Electronics', slug: 'electronics', description: 'Phones, laptops, chargers, earbuds, calculators' },
  { name: 'Bags', slug: 'bags', description: 'Backpacks, laptop sleeves, pouches, handbags' },
  { name: 'Documents', slug: 'documents', description: 'Student ID cards, hall tickets, certificates, wallets' },
  { name: 'Clothing', slug: 'clothing', description: 'Jackets, hoodies, lab coats, caps' },
  { name: 'Accessories', slug: 'accessories', description: 'Watches, glasses, water bottles, umbrellas' },
  { name: 'Keys', slug: 'keys', description: 'Room keys, bike keys, keychains' },
  { name: 'Books', slug: 'books', description: 'Textbooks, engineering notebooks, lab records' },
  { name: 'Jewellery', slug: 'jewellery', description: 'Rings, chains, bracelets, earrings' },
  { name: 'Sports Equipment', slug: 'sports-equipment', description: 'Rackets, balls, gym gear' },
  { name: 'Other', slug: 'other', description: 'Miscellaneous personal belongings' },
];

const seedDatabase = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/smart_lost_and_found';
  await mongoose.connect(uri);
  console.log('Connected to MongoDB for seeding...');

  await Promise.all([
    User.deleteMany({}),
    Item.deleteMany({}),
    Claim.deleteMany({}),
    Notification.deleteMany({}),
    Category.deleteMany({}),
  ]);

  await Category.insertMany(DEFAULT_CATEGORIES);

  const adminPasswordHash = await bcrypt.hash('Admin@1234', 10);
  const userPasswordHash = await bcrypt.hash('Student@1234', 10);

  const [adminUser, aarav, priya, rohan, sneha] = await User.insertMany([
    {
      name: 'Campus Security Admin',
      email: 'admin@campus.edu',
      passwordHash: adminPasswordHash,
      phone: '9876543210',
      role: 'admin',
    },
    {
      name: 'Aarav Sharma',
      email: 'aarav.cse@campus.edu',
      passwordHash: userPasswordHash,
      phone: '9845011223',
      role: 'user',
    },
    {
      name: 'Priya Nair',
      email: 'priya.ece@campus.edu',
      passwordHash: userPasswordHash,
      phone: '9845099887',
      role: 'user',
    },
    {
      name: 'Rohan Kulkarni',
      email: 'rohan.ise@campus.edu',
      passwordHash: userPasswordHash,
      phone: '9845055443',
      role: 'user',
    },
    {
      name: 'Sneha Reddy',
      email: 'sneha.me@campus.edu',
      passwordHash: userPasswordHash,
      phone: '9845077665',
      role: 'user',
    },
  ]);

  const now = Date.now();
  const daysAgo = (days) => new Date(now - days * 24 * 60 * 60 * 1000);

  const items = await Item.insertMany([
    {
      title: 'Black Wildcraft College Backpack',
      description:
        'Black 32L Wildcraft backpack with two main compartments, side mesh bottle pocket, and a small blue keychain loop on the front zipper.',
      category: 'Bags',
      reportType: 'lost',
      dateOfIncident: daysAgo(1),
      locationName: 'Central Library Reading Hall',
      latitude: 12.9716,
      longitude: 77.5946,
      identifyingCharacteristics: 'Contains a spiral DSA notebook and a silver Casio scientific calculator inside front pocket.',
      contactPreference: 'in_app',
      reportedBy: aarav._id,
      status: 'active',
    },
    {
      title: 'Black Backpack with Blue Keychain',
      description:
        'Found a black college backpack left near the second floor library study desks after evening hours.',
      category: 'Bags',
      reportType: 'found',
      dateOfIncident: daysAgo(1),
      locationName: 'Central Library 2nd Floor',
      latitude: 12.9718,
      longitude: 77.5948,
      identifyingCharacteristics: 'Has a Casio fx-991EX calculator and DSA notes inside. Handed over to library security desk.',
      contactPreference: 'in_app',
      reportedBy: priya._id,
      status: 'active',
    },
    {
      title: 'VTU Student Identity Card (CSE)',
      description:
        'Lost my laminated college student ID card with blue lanyard near the main auditorium entrance.',
      category: 'Documents',
      reportType: 'lost',
      dateOfIncident: daysAgo(2),
      locationName: 'Main Auditorium Entrance',
      latitude: 12.9721,
      longitude: 77.5939,
      identifyingCharacteristics: 'USN ends with CS042, blue ribbon lanyard with metal clip.',
      contactPreference: 'email',
      reportedBy: rohan._id,
      status: 'active',
    },
    {
      title: 'White Wireless Earbuds Charging Case',
      description:
        'Lost white TWS wireless earbuds inside a compact oval charging case during lunch break.',
      category: 'Electronics',
      reportType: 'lost',
      dateOfIncident: daysAgo(3),
      locationName: 'Campus Food Court',
      latitude: 12.9709,
      longitude: 77.5952,
      identifyingCharacteristics: 'Small scratch on the back hinge and a faint sticker mark inside the lid.',
      contactPreference: 'in_app',
      reportedBy: sneha._id,
      status: 'active',
    },
    {
      title: 'White TWS Earbuds Case Found',
      description:
        'Found a white wireless earbuds charging case on one of the corner tables in the campus cafeteria.',
      category: 'Electronics',
      reportType: 'found',
      dateOfIncident: daysAgo(3),
      locationName: 'Campus Cafeteria / Food Court',
      latitude: 12.971,
      longitude: 77.5951,
      identifyingCharacteristics: 'Left earbud LED blinks amber; small scratch near hinge.',
      contactPreference: 'in_app',
      reportedBy: aarav._id,
      status: 'active',
    },
    {
      title: '65W USB-C Laptop Charger (Lenovo)',
      description:
        'Left my black 65W Type-C laptop power adapter plugged into the wall socket in CSE Lab 3.',
      category: 'Electronics',
      reportType: 'lost',
      dateOfIncident: daysAgo(4),
      locationName: 'CSE Block Lab 3',
      latitude: 12.9725,
      longitude: 77.5942,
      identifyingCharacteristics: 'Has a white velcro cable tie wrapped around the DC cord.',
      contactPreference: 'phone',
      reportedBy: aarav._id,
      status: 'claimed',
    },
    {
      title: '65W Type-C Laptop Power Adapter',
      description:
        'Found a black USB-C laptop charger left at workstation 14 in the CSE computer lab.',
      category: 'Electronics',
      reportType: 'found',
      dateOfIncident: daysAgo(4),
      locationName: 'CSE Block Computer Lab 3',
      latitude: 12.9725,
      longitude: 77.5943,
      identifyingCharacteristics: 'Lenovo 65W adapter with white velcro strap.',
      contactPreference: 'in_app',
      reportedBy: rohan._id,
      status: 'claimed',
    },
    {
      title: 'Matte Blue Insulated Water Bottle',
      description:
        'Found a 1-litre matte blue stainless steel water bottle near the basketball court bleachers.',
      category: 'Accessories',
      reportType: 'found',
      dateOfIncident: daysAgo(5),
      locationName: 'Sports Complex Basketball Court',
      latitude: 12.9702,
      longitude: 77.5935,
      identifyingCharacteristics: 'Has a small dent near the bottom rim and black carabiner cap.',
      contactPreference: 'in_app',
      reportedBy: priya._id,
      status: 'active',
    },
    {
      title: 'Engineering Mathematics III Notebook',
      description:
        'Hardbound brown-covered notebook with handwritten module 1-3 notes and folded assignment sheets.',
      category: 'Books',
      reportType: 'found',
      dateOfIncident: daysAgo(6),
      locationName: 'Lecture Hall Complex Room 204',
      latitude: 12.9719,
      longitude: 77.5955,
      identifyingCharacteristics: 'First page has handwritten timetable and blue sticky notes.',
      contactPreference: 'in_app',
      reportedBy: sneha._id,
      status: 'active',
    },
    {
      title: 'Set of 3 Brass Keys with Red Tag',
      description:
        'Found a keyring with three brass keys and a small red plastic tag near the two-wheeler parking gate.',
      category: 'Keys',
      reportType: 'found',
      dateOfIncident: daysAgo(7),
      locationName: 'North Gate Parking Lot',
      latitude: 12.9731,
      longitude: 77.5949,
      identifyingCharacteristics: 'One Godrej padlock key and two smaller cupboard keys.',
      contactPreference: 'in_app',
      reportedBy: rohan._id,
      status: 'returned',
    },
  ]);

  const chargerFoundItem = items[6];
  const keysFoundItem = items[9];

  const [pendingClaim, approvedClaim] = await Claim.insertMany([
    {
      itemId: chargerFoundItem._id,
      claimantId: aarav._id,
      ownershipDescription:
        'This is my 65W Lenovo Type-C charger that I left at Lab 3 after the afternoon Data Structures session.',
      privateProof:
        'It has a white velcro cable tie on the cord and the serial sticker on the brick ends in 89K.',
      status: 'pending',
    },
    {
      itemId: keysFoundItem._id,
      claimantId: sneha._id,
      ownershipDescription:
        'Those are my hostel room and locker keys on a red tag dropped near North Gate parking.',
      privateProof:
        'One larger Godrej key and two small cupboard keys; red tag has room number 312 written in marker.',
      status: 'approved',
      adminRemarks: 'Verified key count and red tag details at security office. Handover completed.',
      handoverConfirmed: true,
      reviewedBy: adminUser._id,
      reviewedAt: daysAgo(5),
    },
  ]);

  await Notification.insertMany([
    {
      recipientId: aarav._id,
      title: 'Potential Match Discovered (88%)',
      message:
        'A newly found "Black Backpack with Blue Keychain" at Central Library 2nd Floor matches your lost backpack report.',
      type: 'match',
      relatedItemId: items[1]._id,
      isRead: false,
    },
    {
      recipientId: sneha._id,
      title: 'Potential Match Discovered (82%)',
      message:
        'A found "White TWS Earbuds Case Found" at Campus Cafeteria may match your lost wireless earbuds.',
      type: 'match',
      relatedItemId: items[4]._id,
      isRead: false,
    },
    {
      recipientId: rohan._id,
      title: 'New Ownership Claim Submitted',
      message: 'Aarav Sharma submitted an ownership claim for "65W Type-C Laptop Power Adapter".',
      type: 'claim_submitted',
      relatedItemId: chargerFoundItem._id,
      relatedClaimId: pendingClaim._id,
      isRead: false,
    },
    {
      recipientId: sneha._id,
      title: 'Claim Approved & Handover Confirmed',
      message: 'Your claim for "Set of 3 Brass Keys with Red Tag" was approved by Campus Security Admin.',
      type: 'claim_approved',
      relatedItemId: keysFoundItem._id,
      relatedClaimId: approvedClaim._id,
      isRead: true,
    },
  ]);

  console.log('Seed data inserted successfully!');
  console.log('Demo Admin: admin@campus.edu / Admin@1234');
  console.log('Demo Student: aarav.cse@campus.edu / Student@1234');
  await mongoose.disconnect();
};

if (require.main === module) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seeding failed:', err);
      process.exit(1);
    });
}

module.exports = seedDatabase;
