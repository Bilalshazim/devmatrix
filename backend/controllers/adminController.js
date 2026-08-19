const db = require('../config/db');

const ORDER_STATUSES = [
  'Pending',
  'Approved',
  'In Progress',
  'Awaiting Requirements',
  'In Revision',
  'Completed',
  'Cancelled'
];

exports.showAdminDashboard = async (req, res) => {
  try {
    const [orders] = await db.query(
      `SELECT orders.*, users.name AS client_name, users.email AS client_email
       FROM orders
       JOIN users ON users.id = orders.client_id
       ORDER BY orders.created_at DESC`
    );

    const [invoices] = await db.query('SELECT * FROM invoices ORDER BY issued_date DESC');
    const [revisions] = await db.query(
      `SELECT order_revisions.*, orders.service_type FROM order_revisions
       JOIN orders ON orders.id = order_revisions.order_id
       ORDER BY order_revisions.created_at DESC`
    );
    const [messages] = await db.query('SELECT * FROM contact_messages ORDER BY created_at DESC LIMIT 50');
    const [siteReviews] = await db.query('SELECT * FROM reviews ORDER BY created_at DESC');

    const invoicesByOrder = invoices.reduce((acc, inv) => {
      acc[inv.order_id] = acc[inv.order_id] || [];
      acc[inv.order_id].push(inv);
      return acc;
    }, {});

    res.render('admin', {
      title: 'Admin Dashboard',
      user: req.session.user,
      orders,
      invoicesByOrder,
      revisions,
      messages,
      siteReviews,
      statuses: ORDER_STATUSES
    });
  } catch (err) {
    console.error('Admin dashboard error:', err);
    res.status(500).render('error', { title: 'Error', message: 'Could not load the admin dashboard.' });
  }
};

// Price approval toggle: sets budget on the order and flips status to 'Approved'
exports.approveOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const { budget } = req.body;
    await db.query(
      `UPDATE orders SET budget = ?, status = 'Approved' WHERE id = ?`,
      [budget, id]
    );
    res.redirect('/admin');
  } catch (err) {
    console.error('Approve order error:', err);
    res.status(500).render('error', { title: 'Error', message: 'Could not approve the order.' });
  }
};

exports.updateStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (!ORDER_STATUSES.includes(status)) {
      return res.status(400).render('error', { title: 'Error', message: 'Invalid status.' });
    }
    await db.query('UPDATE orders SET status = ? WHERE id = ?', [status, id]);
    res.redirect('/admin');
  } catch (err) {
    console.error('Update status error:', err);
    res.status(500).render('error', { title: 'Error', message: 'Could not update order status.' });
  }
};

exports.updateProgress = async (req, res) => {
  try {
    const { id } = req.params;
    let { progress_percentage, milestone_title, milestone_description } = req.body;
    progress_percentage = Math.max(0, Math.min(100, parseInt(progress_percentage, 10) || 0));

    await db.query('UPDATE orders SET progress_percentage = ? WHERE id = ?', [progress_percentage, id]);

    if (milestone_title) {
      await db.query(
        `INSERT INTO order_milestones (order_id, status_title, description, progress_percentage)
         VALUES (?, ?, ?, ?)`,
        [id, milestone_title, milestone_description || null, progress_percentage]
      );
    }

    res.redirect('/admin');
  } catch (err) {
    console.error('Update progress error:', err);
    res.status(500).render('error', { title: 'Error', message: 'Could not update order progress.' });
  }
};

exports.updateNotes = async (req, res) => {
  try {
    const { id } = req.params;
    const { admin_notes } = req.body;
    await db.query('UPDATE orders SET admin_notes = ? WHERE id = ?', [admin_notes, id]);
    res.redirect('/admin');
  } catch (err) {
    console.error('Update notes error:', err);
    res.status(500).render('error', { title: 'Error', message: 'Could not update admin notes.' });
  }
};

// Payoneer link generator: creates/updates an invoice tied to the order
exports.createInvoice = async (req, res) => {
  try {
    const { id } = req.params;
    const { amount, payoneer_link } = req.body;

    await db.query(
      `INSERT INTO invoices (order_id, amount, payoneer_link, status)
       VALUES (?, ?, ?, 'Unpaid')`,
      [id, amount, payoneer_link]
    );

    res.redirect('/admin');
  } catch (err) {
    console.error('Create invoice error:', err);
    res.status(500).render('error', { title: 'Error', message: 'Could not generate the invoice.' });
  }
};

exports.markInvoicePaid = async (req, res) => {
  try {
    const { invoiceId } = req.params;
    await db.query(`UPDATE invoices SET status = 'Paid' WHERE id = ?`, [invoiceId]);
    res.redirect('/admin');
  } catch (err) {
    console.error('Mark invoice paid error:', err);
    res.status(500).render('error', { title: 'Error', message: 'Could not update invoice status.' });
  }
};

exports.uploadDeliverable = async (req, res) => {
  try {
    const { id } = req.params;
    if (!req.file) {
      return res.redirect('/admin');
    }
    await db.query(
      `INSERT INTO order_deliverables (order_id, file_name, file_path)
       VALUES (?, ?, ?)`,
      [id, req.file.originalname, `/uploads/deliverables/${req.file.filename}`]
    );
    res.redirect('/admin');
  } catch (err) {
    console.error('Upload deliverable error:', err);
    res.status(500).render('error', { title: 'Error', message: 'Could not upload the deliverable.' });
  }
};

exports.updateRevisionStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    await db.query('UPDATE order_revisions SET status = ? WHERE id = ?', [status, id]);
    res.redirect('/admin');
  } catch (err) {
    console.error('Update revision status error:', err);
    res.status(500).render('error', { title: 'Error', message: 'Could not update revision status.' });
  }
};

exports.addReview = async (req, res) => {
  try {
    const { client_name, service_type, rating, review_text } = req.body;
    const safeRating = Math.max(1, Math.min(5, parseInt(rating, 10) || 5));
    await db.query(
      'INSERT INTO reviews (client_name, service_type, rating, review_text) VALUES (?, ?, ?, ?)',
      [client_name, service_type || null, safeRating, review_text]
    );
    res.redirect('/admin');
  } catch (err) {
    console.error('Add review error:', err);
    res.status(500).render('error', { title: 'Error', message: 'Could not add the review.' });
  }
};

exports.deleteReview = async (req, res) => {
  try {
    const { id } = req.params;
    await db.query('DELETE FROM reviews WHERE id = ?', [id]);
    res.redirect('/admin');
  } catch (err) {
    console.error('Delete review error:', err);
    res.status(500).render('error', { title: 'Error', message: 'Could not delete the review.' });
  }
};
