const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const db = require('../db/database');
const { requireAuth } = require('../middleware/auth');
const router = express.Router();

const UPLOAD_DIR = path.join(__dirname, '../public/uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    cb(null, 'avatar_' + req.session.userId + ext);
  }
});
const upload = multer({ storage, limits: { fileSize: 2 * 1024 * 1024 }, fileFilter: (req, file, cb) => file.mimetype.startsWith('image/') ? cb(null, true) : cb(new Error('Images only')) });

router.get('/', requireAuth, (req, res) => {
  const profile = db.get('SELECT * FROM profiles WHERE user_id=?', [req.session.userId]);
  const links = db.all('SELECT * FROM links WHERE user_id=? ORDER BY position', [req.session.userId]);
  const user = db.get('SELECT username,email FROM users WHERE id=?', [req.session.userId]);
  res.render('dashboard', { profile, links, user, success: req.query.saved });
});

router.post('/profile', requireAuth, (req, res) => {
  const { display_name, bio, banner_color, theme } = req.body;
  db.run(`UPDATE profiles SET display_name=?,bio=?,banner_color=?,theme=?,updated_at=datetime('now') WHERE user_id=?`,
    [display_name||'', bio||'', banner_color||'', theme||'dark', req.session.userId]);
  res.redirect('/dashboard?saved=1');
});

router.post('/avatar', requireAuth, upload.single('avatar'), (req, res) => {
  if (!req.file) return res.redirect('/dashboard');
  db.run('UPDATE profiles SET avatar_url=? WHERE user_id=?', ['/uploads/'+req.file.filename, req.session.userId]);
  res.redirect('/dashboard?saved=1');
});

router.post('/links/add', requireAuth, (req, res) => {
  const { label, url, icon } = req.body;
  if (!label || !url) return res.redirect('/dashboard');
  const maxPos = db.get('SELECT MAX(position) as m FROM links WHERE user_id=?', [req.session.userId]);
  db.run('INSERT INTO links (id,user_id,label,url,icon,position) VALUES (?,?,?,?,?,?)',
    [uuidv4(), req.session.userId, label, url, icon||'🔗', (maxPos&&maxPos.m!=null ? maxPos.m : -1)+1]);
  res.redirect('/dashboard?saved=1');
});

router.post('/links/delete', requireAuth, (req, res) => {
  db.run('DELETE FROM links WHERE id=? AND user_id=?', [req.body.link_id, req.session.userId]);
  res.redirect('/dashboard?saved=1');
});

module.exports = router;
