/*
 I declare that this code was written by me.
 I will not copy or allow others to copy my code.
 I understand that copying code is considered as plagiarism.

 Student Name: Elton Seet Shou En
 Student ID: 25012163
 Class: E63C
 Date created: 24/11/2026
*/

const mysql = require('mysql2/promise');
// change password to your own MySQL password
const pool = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: '20June2007',
  database: 'campusbites'
});

module.exports = pool;
