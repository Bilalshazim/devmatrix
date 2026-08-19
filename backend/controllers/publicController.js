const db = require('../config/db');

// Static template gallery. Not DB-backed since these are fixed starting
// points tied to the four service categories, not client-editable records.
const TEMPLATES = [
  { name: 'SaaS Landing', category: 'New Website', accent: 'blue', description: 'Hero, pricing, and feature-grid layout built for product launches.' },
  { name: 'Portfolio & Studio', category: 'New Website', accent: 'amber', description: 'Image-forward layout for agencies and freelancers showcasing work.' },
  { name: 'E-commerce Storefront', category: 'New Website', accent: 'green', description: 'Product grid, cart, and checkout flow ready to connect to a catalog.' },
  { name: 'Analytics Dashboard', category: 'Admin Panel', accent: 'blue', description: 'Charts, tables, and filters for internal reporting tools.' },
  { name: 'Inventory Manager', category: 'Admin Panel', accent: 'amber', description: 'Stock levels, low-stock alerts, and bulk-edit tables.' },
  { name: 'Sales Pipeline CRM', category: 'CRM', accent: 'green', description: 'Kanban-style deal stages with contact and activity tracking.' },
  { name: 'Support Ticket CRM', category: 'CRM', accent: 'blue', description: 'Ticket queue, SLA timers, and customer conversation history.' }
];

exports.showHome = async (req, res) => {
  try {
    const [services] = await db.query('SELECT * FROM services ORDER BY category, title');
    const [reviews] = await db.query('SELECT * FROM reviews ORDER BY created_at DESC LIMIT 3');
    res.render('home', {
      title: 'Home',
      user: req.session.user || null,
      services: services.slice(0, 3),
      reviews
    });
  } catch (err) {
    console.error('Home page error:', err);
    res.status(500).render('error', { title: 'Error', message: 'Could not load the homepage.' });
  }
};

exports.showServices = async (req, res) => {
  try {
    const [services] = await db.query('SELECT * FROM services ORDER BY category, title');
    res.render('services', { title: 'Services', user: req.session.user || null, services });
  } catch (err) {
    console.error('Services page error:', err);
    res.status(500).render('error', { title: 'Error', message: 'Could not load services.' });
  }
};

exports.showTemplates = (req, res) => {
  res.render('templates', { title: 'Templates', user: req.session.user || null, templates: TEMPLATES });
};

exports.showReviews = async (req, res) => {
  try {
    const [reviews] = await db.query('SELECT * FROM reviews ORDER BY created_at DESC');
    res.render('reviews', { title: 'Reviews', user: req.session.user || null, reviews });
  } catch (err) {
    console.error('Reviews page error:', err);
    res.status(500).render('error', { title: 'Error', message: 'Could not load reviews.' });
  }
};

exports.showAbout = (req, res) => {
  res.render('about', { title: 'About', user: req.session.user || null });
};

exports.showContact = (req, res) => {
  res.render('contact', {
    title: 'Contact',
    user: req.session.user || null,
    sent: req.query.sent === '1',
    error: null
  });
};

exports.submitContact = async (req, res) => {
  const { name, email, message } = req.body;
  try {
    if (!name || !email || !message) {
      return res.render('contact', {
        title: 'Contact',
        user: req.session.user || null,
        sent: false,
        error: 'Please fill in your name, email, and message.'
      });
    }

    await db.query(
      'INSERT INTO contact_messages (name, email, message) VALUES (?, ?, ?)',
      [name, email, message]
    );

    res.redirect('/contact?sent=1');
  } catch (err) {
    console.error('Contact form error:', err);
    res.status(500).render('error', { title: 'Error', message: 'Could not send your message.' });
  }
};
