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

async function findByEmail(email) {
  const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
  return rows[0];
}

async function create(name, email, hashedPassword) {
  await db.query(
    'INSERT INTO users (name, email, password) VALUES (?, ?, ?)',
    [name, email, hashedPassword]
  );
}

module.exports = { findByEmail, create };
