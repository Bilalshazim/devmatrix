const db = require('../config/db');

// Client submits a revision request against one of their own orders
exports.createRevision = async (req, res) => {
  try {
    const clientId = req.session.user.id;
    const { order_id, client_feedback } = req.body;

    const [orderRows] = await db.query(
      'SELECT id FROM orders WHERE id = ? AND client_id = ?',
      [order_id, clientId]
    );
    if (orderRows.length === 0) {
      return res.status(404).render('error', { title: 'Not Found', message: 'Order not found.' });
    }

    const attachmentPath = req.file ? `/uploads/revisions/${req.file.filename}` : null;

    await db.query(
      `INSERT INTO order_revisions (order_id, client_feedback, attachment_path, status)
       VALUES (?, ?, ?, 'Requested')`,
      [order_id, client_feedback, attachmentPath]
    );

    await db.query(`UPDATE orders SET status = 'In Revision' WHERE id = ?`, [order_id]);

    res.redirect('/dashboard');
  } catch (err) {
    console.error('Create revision error:', err);
    res.status(500).render('error', { title: 'Error', message: 'Could not submit your revision request.' });
  }
};
