/*
 I declare that this code was written by me.
 I will not copy or allow others to copy my code.
 I understand that copying code is considered as plagiarism.

 Student Name: Elton Seet Shou En
 Student ID: 25012163
 Class: E63C
 Date created: 24/11/2026
*/

require('dotenv').config();

const express = require('express');
const session = require('express-session');

const authController = require('./controllers/authController');
const menuController = require('./controllers/menuController');
const cartController = require('./controllers/cartController');
const orderController = require('./controllers/orderController');
const paymentController = require('./controllers/paymentController');
const { checkLoggedIn } = require('./middleware/auth');

const app = express();

app.set('view engine', 'ejs');
app.use(express.static('public'));

// Stripe webhook needs the raw body to check the signature, so it goes before the other parsers
app.post('/webhook/stripe', express.raw({ type: 'application/json' }), paymentController.webhook);

app.use(express.urlencoded({ extended: false }));

app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 }
}));

// make user and cart count available in every view
app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  res.locals.cartCount = (req.session.cart || []).reduce((sum, c) => sum + c.quantity, 0);
  next();
});

app.get('/', (req, res) => res.redirect('/menu'));

// auth
app.get('/register', authController.showRegister);
app.post('/register', authController.register);
app.get('/login', authController.showLogin);
app.post('/login', authController.login);
app.get('/logout', authController.logout);

// menu
app.get('/menu', menuController.listStalls);
app.get('/menu/:vendorId', menuController.showStallMenu);

// cart
app.get('/cart', checkLoggedIn, cartController.viewCart);
app.post('/cart/add', checkLoggedIn, cartController.addToCart);
app.post('/cart/remove/:itemId', checkLoggedIn, cartController.removeFromCart);

// orders
app.get('/checkout', checkLoggedIn, orderController.showCheckout);
app.post('/orders', checkLoggedIn, orderController.placeOrder);
app.get('/orders', checkLoggedIn, orderController.listMyOrders);
app.get('/orders/:ref', checkLoggedIn, orderController.showOrder);

// payment
app.post('/orders/:ref/pay', checkLoggedIn, paymentController.startPayment);
app.get('/payment/success', checkLoggedIn, paymentController.paymentSuccess);
app.get('/payment/cancel', checkLoggedIn, paymentController.paymentCancel);
app.post('/orders/:ref/check', checkLoggedIn, paymentController.checkStatus);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`CampusBites running on http://localhost:${PORT}`));