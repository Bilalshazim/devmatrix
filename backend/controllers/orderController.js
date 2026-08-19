const db = require('../config/db');

// Client dashboard: services to order, own orders, invoices, deliverables
exports.showDashboard = async (req, res) => {
  try {
    const clientId = req.session.user.id;

    const [services] = await db.query('SELECT * FROM services ORDER BY category, title');
    const [orders] = await db.query(
      'SELECT * FROM orders WHERE client_id = ? ORDER BY created_at DESC',
      [clientId]
    );

    const orderIds = orders.map((o) => o.id);
    let invoices = [];
    let deliverables = [];
    let revisions = [];
    let milestonesByOrder = {};

    if (orderIds.length > 0) {
      const [invoiceRows] = await db.query(
        `SELECT invoices.*, orders.service_type FROM invoices
         JOIN orders ON orders.id = invoices.order_id
         WHERE invoices.order_id IN (?) ORDER BY invoices.issued_date DESC`,
        [orderIds]
      );
      invoices = invoiceRows;

      const [deliverableRows] = await db.query(
        `SELECT order_deliverables.*, orders.service_type FROM order_deliverables
         JOIN orders ON orders.id = order_deliverables.order_id
         WHERE order_deliverables.order_id IN (?) ORDER BY order_deliverables.uploaded_at DESC`,
        [orderIds]
      );
      deliverables = deliverableRows;

      const [revisionRows] = await db.query(
        `SELECT order_revisions.*, orders.service_type FROM order_revisions
         JOIN orders ON orders.id = order_revisions.order_id
         WHERE order_revisions.order_id IN (?) ORDER BY order_revisions.created_at DESC`,
        [orderIds]
      );
      revisions = revisionRows;

      const [milestoneRows] = await db.query(
        `SELECT * FROM order_milestones WHERE order_id IN (?) ORDER BY created_at ASC`,
        [orderIds]
      );
      milestonesByOrder = milestoneRows.reduce((acc, m) => {
        acc[m.order_id] = acc[m.order_id] || [];
        acc[m.order_id].push(m);
        return acc;
      }, {});
    }

    res.render('dashboard', {
      title: 'Client Dashboard',
      user: req.session.user,
      services,
      orders,
      invoices,
      deliverables,
      revisions,
      milestonesByOrder
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    res.status(500).render('error', { title: 'Error', message: 'Could not load your dashboard.' });
  }
};

exports.createOrder = async (req, res) => {
  try {
    const clientId = req.session.user.id;
    const { service_type, project_details, budget } = req.body;

    await db.query(
      `INSERT INTO orders (client_id, service_type, project_details, budget, status, progress_percentage)
       VALUES (?, ?, ?, ?, 'Pending', 0)`,
      [clientId, service_type, project_details, budget || null]
    );

    res.redirect('/dashboard');
  } catch (err) {
    console.error('Create order error:', err);
    res.status(500).render('error', { title: 'Error', message: 'Could not submit your order.' });
  }
};
