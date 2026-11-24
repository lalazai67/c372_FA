/*
 I declare that this code was written by me.
 I will not copy or allow others to copy my code.
 I understand that copying code is considered as plagiarism.

 Student Name: Elton Seet Shou En
 Student ID: 25012163
 Class: E63C
 Date created: 24/11/2026
*/

const db = require('../db');

async function getAllVendors() {
  const [rows] = await db.query('SELECT * FROM vendors ORDER BY stall_name');
  return rows;
}

async function getVendor(vendorId) {
  const [rows] = await db.query('SELECT * FROM vendors WHERE vendor_id = ?', [vendorId]);
  return rows[0];
}

async function getItemsByVendor(vendorId) {
  const [rows] = await db.query(
    'SELECT * FROM menu_items WHERE vendor_id = ? AND available = TRUE',
    [vendorId]
  );
  return rows;
}

async function getItem(itemId) {
  const [rows] = await db.query('SELECT * FROM menu_items WHERE item_id = ?', [itemId]);
  return rows[0];
}

// used at checkout so prices always come from the database
async function getItemsByIds(ids) {
  if (ids.length === 0) return [];
  const [rows] = await db.query(
    'SELECT * FROM menu_items WHERE item_id IN (?) AND available = TRUE',
    [ids]
  );
  return rows;
}

module.exports = { getAllVendors, getVendor, getItemsByVendor, getItem, getItemsByIds };
