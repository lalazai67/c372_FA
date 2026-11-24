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

async function listStalls(req, res) {
  const vendors = await MenuItem.getAllVendors();
  res.render('menu', { vendors });
}

async function showStallMenu(req, res) {
  const vendor = await MenuItem.getVendor(req.params.vendorId);
  if (!vendor) return res.status(404).send('Stall not found.');

  const items = await MenuItem.getItemsByVendor(vendor.vendor_id);
  const error = req.session.cartError || null;
  req.session.cartError = null;

  res.render('stall', { vendor, items, error });
}

module.exports = { listStalls, showStallMenu };
