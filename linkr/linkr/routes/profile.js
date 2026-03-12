const express = require('express');
const db = require('../db/database');
const router = express.Router();

router.get('/:username', (req, res) => {
  const user = db.get('SELECT * FROM users WHERE username=?', [req.params.username.toLowerCase()]);
  if (!user) return res.status(404).render('404', { username: req.params.username });
  const profile = db.get('SELECT * FROM profiles WHERE user_id=?', [user.id]);
  const links = db.all('SELECT * FROM links WHERE user_id=? ORDER BY position', [user.id]);
  if (!req.session.userId || req.session.userId !== user.id)
    db.run('UPDATE profiles SET views=views+1 WHERE user_id=?', [user.id]);
  res.render('profile', { user, profile, links });
});

router.post('/:username/click/:linkId', (req, res) => {
  db.run('UPDATE links SET clicks=clicks+1 WHERE id=?', [req.params.linkId]);
  const link = db.get('SELECT url FROM links WHERE id=?', [req.params.linkId]);
  link ? res.json({ url: link.url }) : res.status(404).json({ error: 'not found' });
});

module.exports = router;
