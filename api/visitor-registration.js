import { neon } from '@neondatabase/serverless';

const allowedOrigins = process.env.VISITOR_ALLOWED_ORIGINS
  ? process.env.VISITOR_ALLOWED_ORIGINS.split(',').map(o => o.trim())
  : [];

function setCorsHeaders(req, res) {
  const origin = req.headers.origin || '';

  const isLocalDevelopment = /^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/.test(origin);
  const originAllowed = allowedOrigins.includes(origin) ||
    (allowedOrigins.length === 0 && isLocalDevelopment);

  if (origin && !originAllowed) {
    res.status(403).json({ status: 'error', message: 'Origin not allowed' });
    return false;
  }

  if (origin && originAllowed) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Access-Control-Max-Age', '600');
    res.setHeader('Vary', 'Origin');
  }

  return true;
}

function stringLength(value) {
  return Buffer.byteLength(value, 'utf8');
}

function requiredString(request, field, maxLength) {
  const value = request[field];

  if (typeof value !== 'string') {
    throw new Error(`${field} is required.`);
  }

  const trimmed = value.trim().replace(/\s+/g, ' ');

  if (trimmed === '' || stringLength(trimmed) > maxLength || /[\x00-\x1F\x7F]/.test(trimmed)) {
    throw new Error(`Invalid ${field}.`);
  }

  return trimmed;
}

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (!setCorsHeaders(req, res)) {
    return;
  }

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(405).json({ status: 'error', message: 'Method not allowed' });
  }

  const contentLength = parseInt(req.headers['content-length'] || '0', 10);
  if (contentLength > 10000) {
    return res.status(413).json({ status: 'error', message: 'Request is too large.' });
  }

  const request = req.body;

  if (typeof request !== 'object' || request === null) {
    return res.status(400).json({ status: 'error', message: 'Request body must be valid JSON.' });
  }

  const action = request.action;
  if (typeof action !== 'string') {
    return res.status(400).json({ status: 'error', message: 'Invalid action.' });
  }

  const sql = neon(process.env.POSTGRES_URL);

  try {
    switch (action) {
      case 'insert': {
        const lastName = requiredString(request, 'lastName', 100);
        const firstName = requiredString(request, 'firstName', 100);
        let middleName = request.middleName ?? null;
        const phoneNumber = requiredString(request, 'phoneNumber', 20);
        const province = requiredString(request, 'province', 150);
        const municipality = requiredString(request, 'municipality', 150);
        const barangay = requiredString(request, 'barangay', 150);

        if (!/^[A-Za-z]+(?: [A-Za-z]+)*$/.test(lastName) || lastName.replace(/\s/g, '').length < 2) {
          return res.status(422).json({ status: 'error', message: 'Invalid lastName.' });
        }

        if (!/^[A-Za-z]+(?: [A-Za-z]+)*$/.test(firstName) || firstName.replace(/\s/g, '').length < 2) {
          return res.status(422).json({ status: 'error', message: 'Invalid firstName.' });
        }

        if (middleName !== null && middleName !== '') {
          if (typeof middleName !== 'string' || !/^[A-Za-z]\.?$/.test(middleName.trim())) {
            return res.status(422).json({ status: 'error', message: 'Invalid middleName.' });
          }
          middleName = middleName.trim();
        } else {
          middleName = null;
        }

        if (!/^\+639\d{9}$/.test(phoneNumber)) {
          return res.status(422).json({ status: 'error', message: 'Invalid phoneNumber.' });
        }

        const checkResult = await sql(
          `SELECT 1
           FROM visitor_register
           WHERE LOWER(TRIM(lastName)) = LOWER(TRIM($1))
             AND LOWER(TRIM(firstName)) = LOWER(TRIM($2))
             AND TRIM(phoneNumber) = TRIM($3)
           LIMIT 1`,
          [lastName, firstName, phoneNumber]
        );

        if (checkResult.length > 0) {
          return res.status(200).json({ status: 'warning', message: 'This visitor is already registered.' });
        }

        await sql(
          `INSERT INTO visitor_register
              (lastName, firstName, middleName, phoneNumber, province, municipality, barangay, register_date)
           VALUES
              ($1, $2, $3, $4, $5, $6, $7, NOW())`,
          [lastName, firstName, middleName, phoneNumber, province, municipality, barangay]
        );

        return res.status(201).json({ status: 'success', message: 'Visitor registered successfully!' });
      }

      case 'count': {
        const countResult = await sql('SELECT COUNT(*) as count FROM visitor_register');
        const count = parseInt(countResult[0].count, 10);
        return res.status(200).json({ status: 'success', count });
      }

      default:
        return res.status(400).json({ status: 'error', message: 'Invalid action.' });
    }
  } catch (error) {
    console.error('Visitor registration error:', error.message);

    if (error.message.includes('required') || error.message.includes('Invalid')) {
      return res.status(422).json({ status: 'error', message: error.message });
    }

    return res.status(500).json({ status: 'error', message: 'A database error occurred.' });
  }
}
