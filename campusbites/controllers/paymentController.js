/*
 I declare that this code was written by me.
 I will not copy or allow others to copy my code.
 I understand that copying code is considered as plagiarism.

 Student Name: Elton Seet Shou En
 Student ID: 25012163
 Class: E63C
 Date created: 01/12/2026
*/

const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const Order = require('../models/Order');
const Payment = require('../models/Payment');

// sends the student to Stripe's hosted page, so card details never touch our server
async function startPayment(req, res) {
  const order = await Order.getByRef(req.params.ref);
  if (!order || order.user_id !== req.session.user.id) {
    return res.status(404).send('Order not found.');
  }
  if (order.status !== 'PENDING_PAYMENT') {
    return res.redirect('/orders/' + order.order_ref);
  }

  // prices come from order_items in our database, not from the browser
  const items = await Order.getItems(order.order_id);
  const lineItems = items.map(i => ({
    price_data: {
      currency: 'sgd',
      product_data: { name: i.name },
      unit_amount: Math.round(Number(i.unit_price) * 100)
    },
    quantity: i.quantity
  }));

  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    line_items: lineItems,
    client_reference_id: order.order_ref,
    metadata: { order_ref: order.order_ref },
    success_url: process.env.BASE_URL + '/payment/success?session_id={CHECKOUT_SESSION_ID}',
    cancel_url: process.env.BASE_URL + '/payment/cancel?ref=' + order.order_ref
  });

  await Payment.create(order.order_id, session.id, order.total_amount, 'CARD', 'PENDING');

  res.redirect(303, session.url);
}

// Stripe sends the student back here after paying
// we ask Stripe for the real result instead of trusting the redirect
async function paymentSuccess(req, res) {
  const sessionId = req.query.session_id;
  if (!sessionId) return res.redirect('/orders');

  const payment = await Payment.getByProviderRef(sessionId);
  if (!payment) return res.status(404).send('Payment not found.');

  const order = await Order.getById(payment.order_id);
  if (order.user_id !== req.session.user.id) {
    return res.status(404).send('Payment not found.');
  }

  const session = await stripe.checkout.sessions.retrieve(sessionId);

  if (session.payment_status === 'paid' && payment.status === 'PENDING') {
    await Payment.updateStatus(payment.payment_id, 'APPROVED');
    await Order.updateStatus(order.order_id, 'PAID');
  }

  res.redirect('/orders/' + order.order_ref);
}

function paymentCancel(req, res) {
  req.session.orderMessage = 'Payment was cancelled. You can try again below.';
  res.redirect('/orders/' + req.query.ref);
}

module.exports = { startPayment, paymentSuccess, paymentCancel };