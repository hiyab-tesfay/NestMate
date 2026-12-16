const express = require('express');
const pool = require('../db');
const { requireUser } = require('./auth');
const router = express.Router();

function validId(value) {
  const n = Number(value);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

function validHouse(body) {
  const image = body?.image;
  const imageOk = image == null || image === '' ||
    (typeof image === 'string' && image.length <= 2000 && /^https:\/\//i.test(image));
  return typeof body?.title === 'string' && body.title.trim().length > 0 && body.title.length <= 255 &&
    typeof body.address === 'string' && body.address.trim().length > 0 && body.address.length <= 500 &&
    Number.isInteger(body.price) && body.price > 0 && body.price <= 2_147_483_647 &&
    Number.isInteger(body.beds) && body.beds >= 0 && body.beds <= 20 &&
    Number.isInteger(body.baths) && body.baths > 0 && body.baths <= 20 &&
    Number.isFinite(body.latitude) && body.latitude >= -90 && body.latitude <= 90 &&
    Number.isFinite(body.longitude) && body.longitude >= -180 && body.longitude <= 180 &&
    (body.sqft == null || (Number.isInteger(body.sqft) && body.sqft >= 0 && body.sqft <= 2_147_483_647)) &&
    (body.property_type == null || (typeof body.property_type === 'string' && body.property_type.length <= 100)) &&
    (body.available_date == null || body.available_date === '' || /^\d{4}-\d{2}-\d{2}$/.test(body.available_date)) &&
    imageOk &&
    (body.description == null || (typeof body.description === 'string' && body.description.length <= 5000));
}

async function getVisibleHouse(id, userId) {
  const result = await pool.query(
    `SELECT h.*, u.name AS owner_name, COALESCE(r.rating, 0)::numeric AS review_rating,
       COALESCE(r.review_count, 0)::int AS actual_review_count
     FROM houses h LEFT JOIN users u ON u.id = h.owner_id
     LEFT JOIN (SELECT house_id, round(avg(rating)::numeric, 1) AS rating, count(*) AS review_count
       FROM reviews GROUP BY house_id) r ON r.house_id = h.id
     WHERE h.id = $1 AND h.published = true AND (h.visibility = 'public' OR h.owner_id = $2)`, [id, userId]);
  return result.rows[0];
}

router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT h.*, u.name AS owner_name, COALESCE(r.rating, 0)::numeric AS review_rating,
       COALESCE(r.review_count, 0)::int AS actual_review_count
       FROM houses h LEFT JOIN users u ON u.id = h.owner_id
       LEFT JOIN (SELECT house_id, round(avg(rating)::numeric, 1) AS rating, count(*) AS review_count
         FROM reviews GROUP BY house_id) r ON r.house_id = h.id
       WHERE h.published = true AND (h.visibility = 'public' OR h.owner_id = $1)
       ORDER BY h.id DESC LIMIT 100`, [req.user?.id || null]);
    res.json(result.rows);
  } catch (error) { console.error(error); res.status(500).json({ error: 'Failed to fetch houses' }); }
});

router.get('/:id', async (req, res) => {
  const id = validId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid listing ID' });
  try {
    const house = await getVisibleHouse(id, req.user?.id || null);
    if (!house) return res.status(404).json({ error: 'Listing not found' });
    res.json(house);
  } catch (error) { console.error(error); res.status(500).json({ error: 'Failed to fetch listing' }); }
});

router.post('/', requireUser, async (req, res) => {
  if (!validHouse(req.body)) return res.status(400).json({ error: 'Invalid listing fields, including coordinates' });
  const h = req.body;
  try {
    const result = await pool.query(
      `INSERT INTO houses (owner_id, title, address, latitude, longitude, price, beds, baths,
         sqft, property_type, available_date, image, description, landlord_name, visibility)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) RETURNING *`,
      [req.user.id, h.title.trim(), h.address.trim(), h.latitude, h.longitude, h.price,
        h.beds, h.baths, Number.isInteger(h.sqft) ? h.sqft : null, h.property_type || 'Apartment',
        h.available_date || null, h.image || null, h.description || '', req.user.name,
        h.visibility === 'private' ? 'private' : 'public']);
    res.status(201).json(result.rows[0]);
  } catch (error) { console.error(error); res.status(500).json({ error: 'Failed to create house' }); }
});

router.patch('/:id', requireUser, async (req, res) => {
  const id = validId(req.params.id);
  if (!id || !validHouse(req.body)) return res.status(400).json({ error: 'Invalid listing' });
  const h = req.body;
  try {
    const result = await pool.query(
      `UPDATE houses SET title=$1,address=$2,latitude=$3,longitude=$4,price=$5,beds=$6,baths=$7,
        sqft=$8,property_type=$9,available_date=$10,image=$11,description=$12,visibility=$13
       WHERE id=$14 AND owner_id=$15 RETURNING *`,
      [h.title.trim(), h.address.trim(), h.latitude, h.longitude, h.price, h.beds, h.baths,
        Number.isInteger(h.sqft) ? h.sqft : null, h.property_type || 'Apartment', h.available_date || null,
        h.image || null, h.description || '', h.visibility === 'private' ? 'private' : 'public', id, req.user.id]);
    if (!result.rows[0]) return res.status(404).json({ error: 'Listing not found' });
    res.json(result.rows[0]);
  } catch (error) { console.error(error); res.status(500).json({ error: 'Failed to update listing' }); }
});

router.delete('/:id', requireUser, async (req, res) => {
  const id = validId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid listing ID' });
  try {
    const result = await pool.query('DELETE FROM houses WHERE id=$1 AND owner_id=$2 RETURNING id', [id, req.user.id]);
    if (!result.rows[0]) return res.status(404).json({ error: 'Listing not found' });
    res.status(204).end();
  } catch (error) { console.error(error); res.status(500).json({ error: 'Failed to delete listing' }); }
});

router.get('/:id/reviews', async (req, res) => {
  const id = validId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid listing ID' });
  try {
    if (!(await getVisibleHouse(id, req.user?.id || null))) return res.status(404).json({ error: 'Listing not found' });
    const result = await pool.query(
      `SELECT r.id, r.rating, r.body AS text, r.created_at AS date, u.name AS "user"
       FROM reviews r JOIN users u ON u.id=r.author_id WHERE r.house_id=$1 ORDER BY r.id DESC`, [id]);
    res.json(result.rows);
  } catch (error) { console.error(error); res.status(500).json({ error: 'Failed to fetch reviews' }); }
});

router.post('/:id/reviews', requireUser, async (req, res) => {
  const id = validId(req.params.id);
  const rating = req.body?.rating;
  const body = typeof req.body?.text === 'string' ? req.body.text.trim() : null;
  if (!id || !Number.isInteger(rating) || rating < 1 || rating > 5 ||
      typeof body !== 'string' || body.length < 1 || body.length > 2000) {
    return res.status(400).json({ error: 'Invalid review' });
  }
  try {
    const result = await pool.query(
      `INSERT INTO reviews (house_id, author_id, rating, body)
       SELECT id, $2, $3, $4 FROM houses
       WHERE id=$1 AND published=true AND (visibility='public' OR owner_id=$2)
       AND owner_id IS DISTINCT FROM $2
       ON CONFLICT (house_id, author_id) DO UPDATE SET rating=$3, body=$4, created_at=now()
       RETURNING id`, [id, req.user.id, rating, body]);
    if (!result.rows[0]) return res.status(404).json({ error: 'Listing not found or owned by you' });
    res.status(201).json({ id: result.rows[0].id });
  } catch (error) { console.error(error); res.status(500).json({ error: 'Failed to save review' }); }
});

module.exports = router;
