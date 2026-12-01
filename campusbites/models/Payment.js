/*
 I declare that this code was written by me.
 I will not copy or allow others to copy my code.
 I understand that copying code is considered as plagiarism.

 Student Name: Elton Seet Shou En
 Student ID: 25012163
 Class: E63C
 Date created: 01/12/2026
*/

const db = require('../db');

async function create(orderId, providerRef, amount, method, status) {
  await db.query(
    'INSERT INTO payments (order_id, provider_ref, amount, method, status) VALUES (?, ?, ?, ?, ?)',
    [orderId, providerRef, amount, method, status]
  );
}

async function getByProviderRef(providerRef) {
  const [rows] = await db.query('SELECT * FROM payments WHERE provider_ref = ?', [providerRef]);
  return rows[0];
}

async function getByOrder(orderId) {
  const [rows] = await db.query(
    'SELECT * FROM payments WHERE order_id = ? ORDER BY created_at DESC, payment_id DESC',
    [orderId]
  );
  return rows;
}

async function updateStatus(paymentId, status) {
  await db.query('UPDATE payments SET status = ? WHERE payment_id = ?', [status, paymentId]);
}

module.exports = { create, getByProviderRef, getByOrder, updateStatus };