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

// gets the order and makes sure it belongs to the logged in student
async function getMyOrder(req, ref) {
  const order = await Order.getByRef(ref);
  if (!order || order.user_id !== req.session.user.id) return null;
  return order;
}

// sends the student to Stripe's hosted page, so card details never touch our server
async function startPayment(req, res) {
  const order = await getMyOrder(req, req.params.ref);
  if (!order) return res.status(404).send('Order not found.');
  if (order.status !== 'PENDING_PAYMENT') return res.redirect('/orders/' + order.order_ref);

  // stop the student from paying twice while one payment is still going
  const payments = await Payment.getByOrder(order.order_id);
  if (payments.some(p => p.status === 'PENDING')) {
    req.session.orderMessage = 'A payment for this order is already in progress.';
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
    payment_intent_data: { metadata: { order_ref: order.order_ref } },
    expires_at: Math.floor(Date.now() / 1000) + 30 * 60, // link only works for 30 min
    success_url: process.env.BASE_URL + '/payment/success?session_id={CHECKOUT_SESSION_ID}',
    cancel_url: process.env.BASE_URL + '/payment/cancel?ref=' + order.order_ref
  });

  await Payment.create(order.order_id, session.id, order.total_amount, 'CARD', 'PENDING');

  res.redirect(303, session.url);
}

async function approvePayment(sessionId) {
  const payment = await Payment.getByProviderRef(sessionId);
  if (!payment || payment.status !== 'PENDING') return;

  await Payment.updateStatus(payment.payment_id, 'APPROVED');
  await Order.updateStatus(payment.order_id, 'PAID');
}

async function cancelPayment(sessionId) {
  const payment = await Payment.getByProviderRef(sessionId);
  if (!payment || payment.status !== 'PENDING') return;

  await Payment.updateStatus(payment.payment_id, 'CANCELLED');
}

// each declined card attempt is saved as its own DECLINED record
async function recordDecline(paymentIntent) {
  const order = await Order.getByRef(paymentIntent.metadata.order_ref);
  if (!order) return;

  const error = paymentIntent.last_payment_error;
  const ref = (error && error.charge) || paymentIntent.id;
  if (await Payment.getByProviderRef(ref)) return;

  await Payment.create(order.order_id, ref, paymentIntent.amount / 100, 'CARD', 'DECLINED');
}

// looks up the card attempt on a Stripe page and saves it if it was declined
async function checkForDecline(sessionId) {
  const session = await stripe.checkout.sessions.retrieve(sessionId, { expand: ['payment_intent'] });
  const paymentIntent = session.payment_intent;

  if (paymentIntent && paymentIntent.last_payment_error) {
    await recordDecline(paymentIntent);
  }
}

// Stripe calls this directly, this is the only place we trust for the final result
async function webhook(req, res) {
  let event;
  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      req.headers['stripe-signature'],
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    // signature does not match, so this did not come from Stripe
    return res.status(400).send('Invalid signature');
  }

  const data = event.data.object;

  if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
    if (data.payment_status === 'paid') await approvePayment(data.id);
  } else if (event.type === 'checkout.session.async_payment_failed') {
    const payment = await Payment.getByProviderRef(data.id);
    if (payment && payment.status === 'PENDING') await Payment.updateStatus(payment.payment_id, 'DECLINED');
  } else if (event.type === 'checkout.session.expired') {
    await cancelPayment(data.id);
  } else if (event.type === 'payment_intent.payment_failed') {
    await recordDecline(data);
  }

  res.json({ received: true });
}

// Stripe sends the student back here after paying
// we only show a message, the webhook is what updates the status
async function paymentSuccess(req, res) {
  const payment = await Payment.getByProviderRef(req.query.session_id || '');
  if (!payment) return res.redirect('/orders');

  const order = await Order.getById(payment.order_id);
  if (order.user_id !== req.session.user.id) return res.redirect('/orders');

  if (payment.status === 'APPROVED') {
    req.session.orderMessage = 'Payment approved. Your order has been sent to the stall.';
  } else {
    req.session.orderMessage = 'Payment received by Stripe. We are waiting for confirmation, this page will update by itself.';
  }

  res.redirect('/orders/' + order.order_ref);
}

// student pressed back on the Stripe page
async function paymentCancel(req, res) {
  const order = await getMyOrder(req, req.query.ref);
  if (!order) return res.redirect('/orders');

  const payments = await Payment.getByOrder(order.order_id);
  const pending = payments.find(p => p.status === 'PENDING');
  let declined = false;

  if (pending) {
    // ask Stripe if a card was declined on this page, in case the webhook missed it
    await checkForDecline(pending.provider_ref);

    // close the Stripe page so it cannot be paid later
    try {
      await stripe.checkout.sessions.expire(pending.provider_ref);
    } catch (err) {
      console.log('Could not expire session:', err.message);
    }
    await Payment.updateStatus(pending.payment_id, 'CANCELLED');

    const latest = await Payment.getByOrder(order.order_id);
    declined = latest.some(p => p.status === 'DECLINED' && p.created_at >= pending.created_at);
  }

  req.session.orderMessage = declined
    ? 'Your card was declined. No money was taken, you can try again with another card.'
    : 'Payment was cancelled. You can try again below.';

  res.redirect('/orders/' + order.order_ref);
}

// asks Stripe directly in case the webhook was missed
async function checkStatus(req, res) {
  const order = await getMyOrder(req, req.params.ref);
  if (!order) return res.status(404).send('Order not found.');

  const payments = await Payment.getByOrder(order.order_id);
  const pending = payments.find(p => p.status === 'PENDING');

  if (pending) {
    const session = await stripe.checkout.sessions.retrieve(pending.provider_ref);

    if (session.payment_status === 'paid') {
      await approvePayment(session.id);
      req.session.orderMessage = 'Payment approved. Your order has been sent to the stall.';
    } else if (session.status === 'expired') {
      await cancelPayment(session.id);
      req.session.orderMessage = 'That payment expired. You can try again below.';
    } else {
      await checkForDecline(session.id);
      req.session.orderMessage = 'Stripe has not confirmed this payment yet.';
    }
  }

  res.redirect('/orders/' + order.order_ref);
}

module.exports = { startPayment, webhook, paymentSuccess, paymentCancel, checkStatus };