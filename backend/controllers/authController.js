const bcrypt = require('bcrypt');
const db = require('../config/db');

function toSessionUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatar_url: user.avatar_url
  };
}

exports.showLogin = (req, res) => {
  res.render('login', { title: 'Login', error: null });
};

exports.localSignup = async (req, res) => {
  const { name, email, password, phone } = req.body;
  try {
    if (!name || !email || !password) {
      return res.render('login', { title: 'Login', error: 'All fields are required to sign up.' });
    }

    const [existing] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.render('login', { title: 'Login', error: 'An account with that email already exists.' });
    }

    const hashed = await bcrypt.hash(password, 10);
    const [result] = await db.query(
      `INSERT INTO users (name, email, password, provider, phone, role)
       VALUES (?, ?, ?, 'local', ?, 'client')`,
      [name, email, hashed, phone || null]
    );

    const [rows] = await db.query('SELECT * FROM users WHERE id = ?', [result.insertId]);
    req.session.user = toSessionUser(rows[0]);
    return res.redirect('/dashboard');
  } catch (err) {
    console.error('Signup error:', err);
    return res.render('login', { title: 'Login', error: 'Something went wrong. Please try again.' });
  }
};

exports.localLogin = async (req, res) => {
  const { email, password } = req.body;
  try {
    const [rows] = await db.query('SELECT * FROM users WHERE email = ? AND provider = ?', [email, 'local']);
    const user = rows[0];

    if (!user || !user.password) {
      return res.render('login', { title: 'Login', error: 'Invalid email or password.' });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.render('login', { title: 'Login', error: 'Invalid email or password.' });
    }

    req.session.user = toSessionUser(user);
    return res.redirect(user.role === 'admin' ? '/admin' : '/dashboard');
  } catch (err) {
    console.error('Login error:', err);
    return res.render('login', { title: 'Login', error: 'Something went wrong. Please try again.' });
  }
};

exports.googleCallback = (req, res) => {
  req.session.user = toSessionUser(req.user);
  res.redirect(req.user.role === 'admin' ? '/admin' : '/dashboard');
};

exports.logout = (req, res) => {
  req.session.destroy(() => {
    res.redirect('/login');
  });
};
