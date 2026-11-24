/*
 I declare that this code was written by me.
 I will not copy or allow others to copy my code.
 I understand that copying code is considered as plagiarism.

 Student Name: Elton Seet Shou En
 Student ID: 25012163
 Class: E63C
 Date created: 24/11/2026
*/

const bcrypt = require('bcryptjs');
const User = require('../models/User');

function showRegister(req, res) {
  res.render('register', { error: null });
}

async function register(req, res) {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.render('register', { error: 'Please fill in all fields.' });
  }
  if (password.length < 8) {
    return res.render('register', { error: 'Password must be at least 8 characters.' });
  }

  const existing = await User.findByEmail(email);
  if (existing) {
    return res.render('register', { error: 'Email is already registered.' });
  }

  // never store plain passwords
  const hashed = await bcrypt.hash(password, 10);
  await User.create(name, email, hashed);
  res.redirect('/login');
}

function showLogin(req, res) {
  res.render('login', { error: null });
}

async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findByEmail(email);

  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.render('login', { error: 'Invalid email or password.' });
  }

  req.session.user = { id: user.user_id, name: user.name, role: user.role };
  req.session.cart = [];
  res.redirect('/menu');
}

function logout(req, res) {
  req.session.destroy(() => res.redirect('/login'));
}

module.exports = { showRegister, register, showLogin, login, logout };
