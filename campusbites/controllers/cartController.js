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

// cart only keeps item ids and quantities, prices are looked up again at checkout
async function viewCart(req, res) {
  const cart = req.session.cart || [];
  const items = await MenuItem.getItemsByIds(cart.map(c => c.itemId));

  let total = 0;
  const lines = items.map(item => {
    const qty = cart.find(c => c.itemId === item.item_id).quantity;
    const subtotal = Number(item.price) * qty;
    total += subtotal;
    return { ...item, quantity: qty, subtotal };
  });

  res.render('cart', { lines, total });
}

async function addToCart(req, res) {
  const itemId = parseInt(req.body.itemId);
  const quantity = parseInt(req.body.quantity);

  const item = await MenuItem.getItem(itemId);
  if (!item || !item.available) return res.status(400).send('Item not available.');

  if (isNaN(quantity) || quantity < 1 || quantity > 10) {
    req.session.cartError = 'Quantity must be between 1 and 10.';
    return res.redirect('/menu/' + item.vendor_id);
  }

  const cart = req.session.cart || [];

  // one order is collected from one stall, so the cart can only hold one stall's food
  if (cart.length > 0 && cart[0].vendorId !== item.vendor_id) {
    req.session.cartError = 'Your cart has food from another stall. Check out or clear it first.';
    return res.redirect('/menu/' + item.vendor_id);
  }

  const existing = cart.find(c => c.itemId === itemId);
  if (existing) {
    existing.quantity = Math.min(existing.quantity + quantity, 10);
  } else {
    cart.push({ itemId, vendorId: item.vendor_id, quantity });
  }

  req.session.cart = cart;
  res.redirect('/cart');
}

function removeFromCart(req, res) {
  const itemId = parseInt(req.params.itemId);
  req.session.cart = (req.session.cart || []).filter(c => c.itemId !== itemId);
  res.redirect('/cart');
}

module.exports = { viewCart, addToCart, removeFromCart };
