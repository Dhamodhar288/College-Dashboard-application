const http = require('http');
const url = require('url');
const fs = require('fs');
const path = require('path');

const HOST = '0.0.0.0';
const PORT = process.env.PORT ? Number(process.env.PORT) : 3000;

const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const PUBLIC_DIR = path.join(__dirname, 'public');

function ensureDataFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const seed = {
      colleges: getSeedColleges(),
      favorites: [],
      reviews: []
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), 'utf-8');
  } else {
    // If db exists but malformed, attempt to repair minimally
    try {
      const obj = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8') || '{}');
      let changed = false;
      if (!Array.isArray(obj.colleges)) { obj.colleges = getSeedColleges(); changed = true; }
      if (!Array.isArray(obj.favorites)) { obj.favorites = []; changed = true; }
      if (!Array.isArray(obj.reviews)) { obj.reviews = []; changed = true; }
      if (changed) fs.writeFileSync(DB_FILE, JSON.stringify(obj, null, 2), 'utf-8');
    } catch (e) {
      const seed = { colleges: getSeedColleges(), favorites: [], reviews: [] };
      fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), 'utf-8');
    }
  }
}

function getSeedColleges() {
  return [
    { id: 'c1', name: 'Alpha Institute of Technology', location: 'Hyderabad', course: 'CSE', fee: 120000 },
    { id: 'c2', name: 'Beta College of Engineering', location: 'Bangalore', course: 'ECE', fee: 100000 },
    { id: 'c3', name: 'Gamma School of Business', location: 'Chennai', course: 'MBA', fee: 150000 },
    { id: 'c4', name: 'Delta University', location: 'Hyderabad', course: 'ECE', fee: 90000 },
    { id: 'c5', name: 'Epsilon Engineering College', location: 'Bangalore', course: 'CSE', fee: 140000 },
    { id: 'c6', name: 'Zeta Management Institute', location: 'Chennai', course: 'MBA', fee: 130000 },
    { id: 'c7', name: 'Eta Tech University', location: 'Hyderabad', course: 'CSE', fee: 160000 },
    { id: 'c8', name: 'Theta Polytechnic', location: 'Bangalore', course: 'ECE', fee: 80000 },
    { id: 'c9', name: 'Iota Business School', location: 'Chennai', course: 'MBA', fee: 110000 },
    { id: 'c10', name: 'Kappa Institute', location: 'Hyderabad', course: 'ECE', fee: 95000 },
    { id: 'c11', name: 'Lambda College', location: 'Bangalore', course: 'CSE', fee: 115000 },
    { id: 'c12', name: 'Mu University', location: 'Chennai', course: 'MBA', fee: 170000 }
  ];
}

function readDb() {
  ensureDataFile();
  const raw = fs.readFileSync(DB_FILE, 'utf-8');
  return JSON.parse(raw);
}

function writeDb(db) {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
}

function sendJson(res, statusCode, data) {
  const body = JSON.stringify(data);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}

function sendText(res, statusCode, text, contentType = 'text/plain') {
  res.writeHead(statusCode, { 'Content-Type': contentType });
  res.end(text);
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', chunk => { data += chunk; });
    req.on('end', () => {
      if (!data) return resolve({});
      try { resolve(JSON.parse(data)); } catch (e) { resolve({}); }
    });
    req.on('error', reject);
  });
}

function getContentType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
    case '.html': return 'text/html; charset=utf-8';
    case '.css': return 'text/css; charset=utf-8';
    case '.js': return 'application/javascript; charset=utf-8';
    case '.json': return 'application/json; charset=utf-8';
    case '.png': return 'image/png';
    case '.jpg':
    case '.jpeg': return 'image/jpeg';
    case '.svg': return 'image/svg+xml';
    default: return 'application/octet-stream';
  }
}

function serveStatic(req, res) {
  let reqPath = url.parse(req.url).pathname || '/';
  if (reqPath === '/') reqPath = '/index.html';
  const filePath = path.normalize(path.join(PUBLIC_DIR, reqPath));
  if (!filePath.startsWith(PUBLIC_DIR)) {
    return sendText(res, 403, 'Forbidden');
  }
  fs.readFile(filePath, (err, content) => {
    if (err) {
      if (err.code === 'ENOENT') return sendText(res, 404, 'Not found');
      return sendText(res, 500, 'Server error');
    }
    res.writeHead(200, { 'Content-Type': getContentType(filePath) });
    res.end(content);
  });
}

function handleApi(req, res) {
  const parsed = url.parse(req.url, true);
  const pathname = parsed.pathname || '';
  const method = req.method || 'GET';

  if (method === 'GET' && pathname === '/api/colleges') {
    const db = readDb();
    let results = db.colleges.slice();
    const { location, course, feeMin, feeMax, search, sort } = parsed.query;

    if (location && location !== 'All') {
      results = results.filter(c => c.location.toLowerCase() === String(location).toLowerCase());
    }
    if (course && course !== 'All') {
      results = results.filter(c => c.course.toLowerCase() === String(course).toLowerCase());
    }
    const min = feeMin ? Number(feeMin) : undefined;
    const max = feeMax ? Number(feeMax) : undefined;
    if (typeof min === 'number' && !Number.isNaN(min)) {
      results = results.filter(c => c.fee >= min);
    }
    if (typeof max === 'number' && !Number.isNaN(max)) {
      results = results.filter(c => c.fee <= max);
    }
    if (search) {
      const q = String(search).toLowerCase();
      results = results.filter(c => c.name.toLowerCase().includes(q));
    }
    if (sort === 'fee_asc') {
      results.sort((a, b) => a.fee - b.fee);
    } else if (sort === 'fee_desc') {
      results.sort((a, b) => b.fee - a.fee);
    }
    return sendJson(res, 200, results);
  }

  if (method === 'GET' && pathname === '/api/favorites') {
    const db = readDb();
    const favoriteIds = new Set(db.favorites);
    const favoriteColleges = db.colleges.filter(c => favoriteIds.has(c.id));
    return sendJson(res, 200, favoriteColleges);
  }

  if (method === 'POST' && pathname === '/api/favorites') {
    return parseBody(req).then(body => {
      const collegeId = body.collegeId;
      if (!collegeId) return sendJson(res, 400, { error: 'collegeId required' });
      const db = readDb();
      const exists = db.colleges.some(c => c.id === collegeId);
      if (!exists) return sendJson(res, 404, { error: 'College not found' });
      if (!db.favorites.includes(collegeId)) {
        db.favorites.push(collegeId);
        writeDb(db);
      }
      return sendJson(res, 200, { success: true });
    });
  }

  if (method === 'DELETE' && pathname.startsWith('/api/favorites/')) {
    const collegeId = pathname.split('/').pop();
    const db = readDb();
    const before = db.favorites.length;
    db.favorites = db.favorites.filter(id => id !== collegeId);
    if (db.favorites.length !== before) writeDb(db);
    return sendJson(res, 200, { success: true });
  }

  if (method === 'GET' && pathname === '/api/reviews') {
    const db = readDb();
    const { collegeId } = parsed.query;
    let reviews = db.reviews.slice();
    if (collegeId) {
      reviews = reviews.filter(r => r.collegeId === collegeId);
    }
    // newest first
    reviews.sort((a, b) => b.createdAt - a.createdAt);
    return sendJson(res, 200, reviews);
  }

  if (method === 'POST' && pathname === '/api/reviews') {
    return parseBody(req).then(body => {
      const { collegeId, rating, comment } = body || {};
      if (!collegeId || !rating || typeof comment !== 'string') {
        return sendJson(res, 400, { error: 'collegeId, rating, comment required' });
      }
      const db = readDb();
      const college = db.colleges.find(c => c.id === collegeId);
      if (!college) return sendJson(res, 404, { error: 'College not found' });
      const safeRating = Math.max(1, Math.min(5, Number(rating)));
      const review = {
        id: 'r_' + Date.now(),
        collegeId,
        collegeName: college.name,
        rating: safeRating,
        comment: String(comment).slice(0, 1000),
        createdAt: Date.now()
      };
      db.reviews.push(review);
      writeDb(db);
      return sendJson(res, 201, review);
    });
  }

  return false;
}

const server = http.createServer((req, res) => {
  const parsed = url.parse(req.url);
  if ((parsed.pathname || '').startsWith('/api/')) {
    const handled = handleApi(req, res);
    if (handled !== false) return; // handled inside
    return sendText(res, 404, 'API route not found');
  }
  if (req.method === 'GET') {
    return serveStatic(req, res);
  }
  return sendText(res, 405, 'Method not allowed');
});

server.listen(PORT, HOST, () => {
  ensureDataFile();
  console.log(`Server running at http://localhost:${PORT}`);
});


