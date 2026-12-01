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

// saves the order and its items together, if one fails nothing is saved
async function create(orderRef, userId, vendorId, total, lines) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [result] = await conn.query(
      'INSERT INTO orders (order_ref, user_id, vendor_id, total_amount) VALUES (?, ?, ?, ?)',
      [orderRef, userId, vendorId, total]
    );

    for (const line of lines) {
      await conn.query(
        'INSERT INTO order_items (order_id, item_id, quantity, unit_price) VALUES (?, ?, ?, ?)',
        [result.insertId, line.item_id, line.quantity, line.price]
      );
    }

    await conn.commit();
    return result.insertId;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function getByUser(userId) {
  const [rows] = await db.query(
    `SELECT o.*, v.stall_name FROM orders o
     JOIN vendors v ON o.vendor_id = v.vendor_id
     WHERE o.user_id = ? ORDER BY o.created_at DESC`,
    [userId]
  );
  return rows;
}

async function getByRef(orderRef) {
  const [rows] = await db.query(
    `SELECT o.*, v.stall_name FROM orders o
     JOIN vendors v ON o.vendor_id = v.vendor_id
     WHERE o.order_ref = ?`,
    [orderRef]
  );
  return rows[0];
}

async function getById(orderId) {
  const [rows] = await db.query('SELECT * FROM orders WHERE order_id = ?', [orderId]);
  return rows[0];
}

async function updateStatus(orderId, status) {
  await db.query('UPDATE orders SET status = ? WHERE order_id = ?', [status, orderId]);
}

async function getItems(orderId) {
  const [rows] = await db.query(
    `SELECT oi.*, m.name FROM order_items oi
     JOIN menu_items m ON oi.item_id = m.item_id
     WHERE oi.order_id = ?`,
    [orderId]
  );
  return rows;
}

module.exports = { create, getByUser, getByRef, getById, updateStatus, getItems };