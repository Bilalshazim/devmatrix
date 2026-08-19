require('dotenv').config();

const path = require('path');
const express = require('express');
const session = require('express-session');
const MySQLStore = require('express-mysql-session')(session);
const cors = require('cors');
const passport = require('./config/passport');

const publicRoutes = require('./routes/publicRoutes');
const authRoutes = require('./routes/authRoutes');
const orderRoutes = require('./routes/orderRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();
const PORT = process.env.PORT || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

// Behind Railway's (or any) reverse proxy, so express-session can tell the
// connection is HTTPS and set secure cookies correctly.
if (IS_PRODUCTION) {
  app.set('trust proxy', 1);
}

const sessionStore = new MySQLStore({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  createDatabaseTable: true,
  schema: {
    tableName: 'sessions',
    columnNames: { session_id: 'session_id', expires: 'expires', data: 'data' }
  }
});

// View engine: EJS templates live in frontend/views
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '..', 'frontend', 'views'));

// Static assets: CSS/JS live in frontend/public, the logo lives in /icons
app.use(express.static(path.join(__dirname, '..', 'frontend', 'public')));
app.use('/icons', express.static(path.join(__dirname, '..', 'icons')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use(cors());
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use(
  session({
    secret: process.env.SESSION_SECRET || 'devmatrix_dev_secret',
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 1000 * 60 * 60 * 24, // 1 day
      secure: IS_PRODUCTION,
      sameSite: 'lax'
    }
  })
);

app.use(passport.initialize());
app.use(passport.session());

app.use('/', publicRoutes);
app.use('/', authRoutes);
app.use('/', orderRoutes);
app.use('/', adminRoutes);

app.use((req, res) => {
  res.status(404).render('error', { title: 'Not Found', message: 'Page not found.' });
});

app.listen(PORT, () => {
  console.log(`DevMatrix server running at http://localhost:${PORT}`);
});
