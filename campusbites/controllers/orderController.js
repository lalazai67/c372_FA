/*
 I declare that this code was written by me.
 I will not copy or allow others to copy my code.
 I understand that copying code is considered as plagiarism.

 Student Name: Elton Seet Shou En
 Student ID: 25012163
 Class: E63C
 Date created: 24/11/2026
*/

const MenuItem = require('../models/MenuItem');
const Order = require('../models/Order');
const Payment = require('../models/Payment');

// works out the total from database prices, never from the browser
async function buildOrder(cart) {
  const items = await MenuItem.getItemsByIds(cart.map(c => c.itemId));

  let total = 0;
  const lines = items.map(item => {
    const qty = cart.find(c => c.itemId === item.item_id).quantity;
    total += Number(item.price) * qty;
    return { item_id: item.item_id, name: item.name, price: Number(item.price), quantity: qty };
  });

  return { lines, total: Math.round(total * 100) / 100 };
}

async function showCheckout(req, res) {
  const cart = req.session.cart || [];
  if (cart.length === 0) return res.redirect('/cart');

  const { lines, total } = await buildOrder(cart);
  const vendor = await MenuItem.getVendor(cart[0].vendorId);

  res.render('checkout', { lines, total, vendor });
}

async function placeOrder(req, res) {
  const cart = req.session.cart || [];
  if (cart.length === 0) return res.redirect('/cart');

  const { lines, total } = await buildOrder(cart);
  if (lines.length === 0) return res.redirect('/cart');

  const orderRef = 'CB' + Date.now();
  await Order.create(orderRef, req.session.user.id, cart[0].vendorId, total, lines);

  req.session.cart = [];

  // go straight to payment, 307 keeps it as a POST
  res.redirect(307, '/orders/' + orderRef + '/pay');
}

async function listMyOrders(req, res) {
  const orders = await Order.getByUser(req.session.user.id);
  res.render('orders', { orders });
}

async function showOrder(req, res) {
  const order = await Order.getByRef(req.params.ref);

  // students can only see their own orders
  if (!order || (order.user_id !== req.session.user.id && req.session.user.role !== 'admin')) {
    return res.status(404).send('Order not found.');
  }

  const items = await Order.getItems(order.order_id);
  const payments = await Payment.getByOrder(order.order_id);

  const message = req.session.orderMessage;
  req.session.orderMessage = null;

  res.render('orderDetail', { order, items, payments, message });
}

module.exports = { showCheckout, placeOrder, listMyOrders, showOrder };