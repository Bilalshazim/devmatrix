const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const db = require('./db');

passport.serializeUser((user, done) => {
  done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
  try {
    const [rows] = await db.query('SELECT * FROM users WHERE id = ?', [id]);
    done(null, rows[0] || null);
  } catch (err) {
    done(err);
  }
});

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_CALLBACK_URL
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        const email = profile.emails && profile.emails[0] ? profile.emails[0].value : null;
        const avatar = profile.photos && profile.photos[0] ? profile.photos[0].value : null;

        const [existing] = await db.query(
          'SELECT * FROM users WHERE provider = ? AND provider_id = ?',
          ['google', profile.id]
        );

        if (existing.length > 0) {
          return done(null, existing[0]);
        }

        // Link by email if an account already exists (e.g. local signup with same email)
        if (email) {
          const [byEmail] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
          if (byEmail.length > 0) {
            await db.query(
              'UPDATE users SET provider = ?, provider_id = ?, avatar_url = ? WHERE id = ?',
              ['google', profile.id, avatar, byEmail[0].id]
            );
            const [updated] = await db.query('SELECT * FROM users WHERE id = ?', [byEmail[0].id]);
            return done(null, updated[0]);
          }
        }

        const [result] = await db.query(
          `INSERT INTO users (name, email, provider, provider_id, avatar_url, role)
           VALUES (?, ?, 'google', ?, ?, 'client')`,
          [profile.displayName, email, profile.id, avatar]
        );
        const [created] = await db.query('SELECT * FROM users WHERE id = ?', [result.insertId]);
        return done(null, created[0]);
      } catch (err) {
        return done(err);
      }
    }
  )
);

module.exports = passport;
