const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const prisma = require('./db');
const bcrypt = require('bcryptjs');

dotenv.config();
const app = express();
const PORT = process.env.PORT || 5000;

// ============================================================
// ✅ CORS — Configuration robuste (localhost + Vercel + previews)
// ============================================================
const allowedOrigins = [
  'http://localhost:3000',
  'http://localhost:3001',
  'http://localhost:5173',
  'https://afi-collection-frontend.vercel.app',
  'https://afi-collection.vercel.app',
];

const corsOptions = {
  origin: (origin, callback) => {
    // Autoriser les requêtes sans origin (Postman, curl, mobile natif)
    if (!origin) return callback(null, true);
    // Autoriser toutes les previews *.vercel.app
    if (allowedOrigins.includes(origin) || /\.vercel\.app$/.test(origin)) {
      return callback(null, true);
    }
    callback(new Error(`CORS bloqué pour l'origine : ${origin}`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
};

// ✅ Gérer les preflight OPTIONS avant TOUTES les routes
app.options('*', cors(corsOptions));
app.use(cors(corsOptions));
app.use(express.json());

// ============================================================
// ✅ ROUTE HEALTH — pour ping et monitoring
// ============================================================
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    service: 'AFI Collection API',
  });
});

// Route racine
app.get('/', (req, res) => {
  res.json({ message: 'API AFI Collection en ligne', status: 'ok' });
});

// ============================================================
// ✅ KEEP-ALIVE — ping toutes les 14 min pour éviter cold start Render
// ============================================================
const SELF_URL = process.env.RENDER_EXTERNAL_URL || `http://localhost:${PORT}`;

setInterval(async () => {
  try {
    const response = await fetch(`${SELF_URL}/api/health`);
    const data = await response.json();
    console.log(`🏓 Keep-alive ping OK — ${data.timestamp}`);
  } catch (err) {
    console.warn(`⚠️ Keep-alive ping échoué : ${err.message}`);
  }
}, 14 * 60 * 1000); // 14 minutes

// ============================================================
// ✅ AUTHENTIFICATION ADMIN
// ============================================================
const authAdmin = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (token === 'admin-secret-token-2026') next();
  else res.status(401).json({ message: 'Non autorisé' });
};

app.post('/api/admin/login', (req, res) => {
  const { email, password } = req.body;
  if (email === 'admin@afi-collection.com' && password === 'admin123') {
    res.json({ token: 'admin-secret-token-2026', user: { name: 'Admin', email, role: 'admin' } });
  } else {
    res.status(401).json({ message: 'Identifiants incorrects' });
  }
});

// ============================================================
// ✅ ROUTES PRODUITS
// ============================================================
app.get('/api/admin/products', authAdmin, async (req, res) => {
  try {
    const products = await prisma.product.findMany();
    res.json(products);
  } catch (err) {
    console.error('GET /api/admin/products', err);
    res.status(500).json({ message: err.message });
  }
});

app.post('/api/admin/products', authAdmin, async (req, res) => {
  try {
    const { name, price, category, description, icon, stock, cloudinaryImage } = req.body;
    const product = await prisma.product.create({
      data: {
        name,
        price: parseFloat(price),
        category,
        description,
        icon,
        stock: parseInt(stock) || 0,
        cloudinaryImage,
      },
    });
    res.status(201).json(product);
  } catch (err) {
    console.error('POST /api/admin/products', err);
    res.status(500).json({ message: err.message });
  }
});

app.put('/api/admin/products/:id', authAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const product = await prisma.product.update({ where: { id }, data: req.body });
    res.json(product);
  } catch (err) {
    console.error('PUT /api/admin/products/:id', err);
    res.status(500).json({ message: err.message });
  }
});

app.delete('/api/admin/products/:id', authAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await prisma.product.delete({ where: { id } });
    res.json({ message: 'Supprimé' });
  } catch (err) {
    console.error('DELETE /api/admin/products/:id', err);
    res.status(500).json({ message: err.message });
  }
});

// ============================================================
// ✅ ROUTES GALERIE
// ============================================================
app.get('/api/admin/gallery', authAdmin, async (req, res) => {
  try {
    const gallery = await prisma.gallery.findMany();
    res.json(gallery);
  } catch (err) {
    console.error('GET /api/admin/gallery', err);
    res.status(500).json({ message: err.message });
  }
});

app.post('/api/admin/gallery', authAdmin, async (req, res) => {
  try {
    const item = await prisma.gallery.create({ data: req.body });
    res.status(201).json(item);
  } catch (err) {
    console.error('POST /api/admin/gallery', err);
    res.status(500).json({ message: err.message });
  }
});

app.put('/api/admin/gallery/:id', authAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const item = await prisma.gallery.update({ where: { id }, data: req.body });
    res.json(item);
  } catch (err) {
    console.error('PUT /api/admin/gallery/:id', err);
    res.status(500).json({ message: err.message });
  }
});

app.delete('/api/admin/gallery/:id', authAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await prisma.gallery.delete({ where: { id } });
    res.json({ message: 'Supprimé' });
  } catch (err) {
    console.error('DELETE /api/admin/gallery/:id', err);
    res.status(500).json({ message: err.message });
  }
});

// ============================================================
// ✅ ROUTES DONS — retourne toujours un tableau
// ============================================================
app.get('/api/admin/donations', authAdmin, async (req, res) => {
  try {
    const donations = await prisma.donation.findMany();
    // Garantir un tableau même si Prisma retourne null/undefined
    res.json(Array.isArray(donations) ? donations : []);
  } catch (err) {
    console.error('GET /api/admin/donations', err);
    // Retourner tableau vide plutôt qu'une erreur 500 qui casse le frontend
    res.status(200).json([]);
  }
});

app.post('/api/admin/donations', authAdmin, async (req, res) => {
  try {
    const donation = await prisma.donation.create({ data: req.body });
    res.status(201).json(donation);
  } catch (err) {
    console.error('POST /api/admin/donations', err);
    res.status(500).json({ message: err.message });
  }
});

app.put('/api/admin/donations/:id', authAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const donation = await prisma.donation.update({ where: { id }, data: req.body });
    res.json(donation);
  } catch (err) {
    console.error('PUT /api/admin/donations/:id', err);
    res.status(500).json({ message: err.message });
  }
});

app.delete('/api/admin/donations/:id', authAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await prisma.donation.delete({ where: { id } });
    res.json({ message: 'Supprimé' });
  } catch (err) {
    console.error('DELETE /api/admin/donations/:id', err);
    res.status(500).json({ message: err.message });
  }
});

// ============================================================
// ✅ ROUTES TÉMOIGNAGES
// ============================================================
app.get('/api/admin/testimonials', authAdmin, async (req, res) => {
  try {
    const testimonials = await prisma.testimonial.findMany();
    res.json(testimonials);
  } catch (err) {
    console.error('GET /api/admin/testimonials', err);
    res.status(500).json({ message: err.message });
  }
});

app.post('/api/admin/testimonials', authAdmin, async (req, res) => {
  try {
    const testimonial = await prisma.testimonial.create({ data: req.body });
    res.status(201).json(testimonial);
  } catch (err) {
    console.error('POST /api/admin/testimonials', err);
    res.status(500).json({ message: err.message });
  }
});

app.put('/api/admin/testimonials/:id', authAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const testimonial = await prisma.testimonial.update({ where: { id }, data: req.body });
    res.json(testimonial);
  } catch (err) {
    console.error('PUT /api/admin/testimonials/:id', err);
    res.status(500).json({ message: err.message });
  }
});

app.delete('/api/admin/testimonials/:id', authAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await prisma.testimonial.delete({ where: { id } });
    res.json({ message: 'Supprimé' });
  } catch (err) {
    console.error('DELETE /api/admin/testimonials/:id', err);
    res.status(500).json({ message: err.message });
  }
});

// ============================================================
// ✅ ROUTES FORMATIONS / ÉVÉNEMENTS
// ============================================================
app.get('/api/admin/formations', authAdmin, async (req, res) => {
  try {
    const formations = await prisma.formation.findMany();
    res.json(formations);
  } catch (err) {
    console.error('GET /api/admin/formations', err);
    res.status(500).json({ message: err.message });
  }
});

app.post('/api/admin/formations', authAdmin, async (req, res) => {
  try {
    const formation = await prisma.formation.create({ data: req.body });
    res.status(201).json(formation);
  } catch (err) {
    console.error('POST /api/admin/formations', err);
    res.status(500).json({ message: err.message });
  }
});

app.put('/api/admin/formations/:id', authAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const formation = await prisma.formation.update({ where: { id }, data: req.body });
    res.json(formation);
  } catch (err) {
    console.error('PUT /api/admin/formations/:id', err);
    res.status(500).json({ message: err.message });
  }
});

app.delete('/api/admin/formations/:id', authAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await prisma.formation.delete({ where: { id } });
    res.json({ message: 'Supprimé' });
  } catch (err) {
    console.error('DELETE /api/admin/formations/:id', err);
    res.status(500).json({ message: err.message });
  }
});

// ============================================================
// ✅ ROUTES MESSAGES
// ============================================================
app.get('/api/admin/messages', authAdmin, async (req, res) => {
  try {
    const messages = await prisma.message.findMany({ orderBy: { createdAt: 'desc' } });
    res.json(messages);
  } catch (err) {
    console.error('GET /api/admin/messages', err);
    res.status(500).json({ message: err.message });
  }
});

app.put('/api/admin/messages/:id', authAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const message = await prisma.message.update({ where: { id }, data: { read: req.body.read } });
    res.json(message);
  } catch (err) {
    console.error('PUT /api/admin/messages/:id', err);
    res.status(500).json({ message: err.message });
  }
});

app.delete('/api/admin/messages/:id', authAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await prisma.message.delete({ where: { id } });
    res.json({ message: 'Supprimé' });
  } catch (err) {
    console.error('DELETE /api/admin/messages/:id', err);
    res.status(500).json({ message: err.message });
  }
});

// ============================================================
// ✅ ROUTES UTILISATEURS (ADMIN)
// ============================================================
app.get('/api/admin/users', authAdmin, async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true, name: true, email: true, role: true,
        status: true, phone: true, createdAt: true, lastLogin: true,
      },
    });
    res.json(users);
  } catch (err) {
    console.error('GET /api/admin/users', err);
    res.status(500).json({ message: err.message });
  }
});

app.post('/api/admin/users', authAdmin, async (req, res) => {
  try {
    const { name, email, password, phone, role, status } = req.body;
    const hashedPassword = password ? await bcrypt.hash(password, 10) : 'temp123';
    const user = await prisma.user.create({
      data: { name, email, password: hashedPassword, phone, role: role || 'client', status: status || 'active' },
    });
    const { password: _, ...userWithoutPassword } = user;
    res.status(201).json(userWithoutPassword);
  } catch (err) {
    console.error('POST /api/admin/users', err);
    res.status(500).json({ message: err.message });
  }
});

app.put('/api/admin/users/:id', authAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { name, email, phone, role, status, password } = req.body;
    const data = { name, email, phone, role, status };
    if (password && password.length > 0) {
      data.password = await bcrypt.hash(password, 10);
    }
    const user = await prisma.user.update({ where: { id }, data });
    const { password: _, ...userWithoutPassword } = user;
    res.json(userWithoutPassword);
  } catch (err) {
    console.error('PUT /api/admin/users/:id', err);
    res.status(500).json({ message: err.message });
  }
});

app.delete('/api/admin/users/:id', authAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await prisma.user.delete({ where: { id } });
    res.json({ message: 'Utilisateur supprimé' });
  } catch (err) {
    console.error('DELETE /api/admin/users/:id', err);
    res.status(500).json({ message: err.message });
  }
});

// ============================================================
// ✅ ROUTES CATÉGORIES & PARAMÈTRES
// ============================================================
app.get('/api/admin/categories', authAdmin, async (req, res) => {
  try {
    const categories = await prisma.category.findMany();
    res.json(categories);
  } catch (err) {
    console.error('GET /api/admin/categories', err);
    res.status(500).json({ message: err.message });
  }
});

app.get('/api/admin/settings', authAdmin, async (req, res) => {
  try {
    const settings = await prisma.setting.findMany();
    const settingsObj = {};
    settings.forEach(s => { settingsObj[s.key] = s.value; });
    res.json(settingsObj);
  } catch (err) {
    console.error('GET /api/admin/settings', err);
    res.status(500).json({ message: err.message });
  }
});

app.put('/api/admin/settings', authAdmin, async (req, res) => {
  try {
    for (const [key, value] of Object.entries(req.body)) {
      await prisma.setting.upsert({
        where: { key },
        update: { value: value.toString() },
        create: { key, value: value.toString() },
      });
    }
    res.json({ message: 'Paramètres mis à jour' });
  } catch (err) {
    console.error('PUT /api/admin/settings', err);
    res.status(500).json({ message: err.message });
  }
});

// ============================================================
// ✅ GESTION DES DEMANDES DE RÔLE
// ============================================================
app.post('/api/profile/role-request', async (req, res) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'Non autorisé' });

  try {
    const decoded = JSON.parse(Buffer.from(token, 'base64').toString());
    const { requestedRole } = req.body;

    const existingRequest = await prisma.roleRequest.findFirst({
      where: { userId: decoded.id, status: 'pending' },
    });

    if (existingRequest) {
      return res.status(400).json({ message: 'Une demande est déjà en attente' });
    }

    const request = await prisma.roleRequest.create({
      data: { userId: decoded.id, requestedRole, status: 'pending' },
    });

    res.json({ message: 'Demande envoyée', request });
  } catch (err) {
    console.error('POST /api/profile/role-request', err);
    res.status(401).json({ message: 'Token invalide' });
  }
});

app.get('/api/admin/role-requests', authAdmin, async (req, res) => {
  try {
    const requests = await prisma.roleRequest.findMany({
      include: { user: { select: { id: true, name: true, email: true, phone: true } } },
      orderBy: { createdAt: 'desc' },
    });
    // Toujours retourner un tableau
    res.json(Array.isArray(requests) ? requests : []);
  } catch (err) {
    console.error('GET /api/admin/role-requests', err);
    res.status(200).json([]);
  }
});

app.put('/api/admin/role-requests/:id/approve', authAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const request = await prisma.roleRequest.findUnique({ where: { id } });
    if (!request) return res.status(404).json({ message: 'Demande non trouvée' });

    await prisma.user.update({
      where: { id: request.userId },
      data: { role: request.requestedRole },
    });

    const updatedRequest = await prisma.roleRequest.update({
      where: { id },
      data: { status: 'approved' },
    });

    res.json({ message: 'Rôle mis à jour', request: updatedRequest });
  } catch (err) {
    console.error('PUT /api/admin/role-requests/:id/approve', err);
    res.status(500).json({ message: err.message });
  }
});

app.put('/api/admin/role-requests/:id/reject', authAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const request = await prisma.roleRequest.update({
      where: { id },
      data: { status: 'rejected' },
    });
    res.json({ message: 'Demande rejetée', request });
  } catch (err) {
    console.error('PUT /api/admin/role-requests/:id/reject', err);
    res.status(500).json({ message: err.message });
  }
});

// ============================================================
// ✅ ROUTES COMMANDES
// ============================================================
app.get('/api/admin/orders', authAdmin, async (req, res) => {
  try {
    const orders = await prisma.order.findMany({ orderBy: { createdAt: 'desc' } });
    res.json(orders);
  } catch (err) {
    console.error('GET /api/admin/orders', err);
    res.status(500).json({ message: err.message });
  }
});

// ============================================================
// ✅ ROUTES PUBLIQUES
// ============================================================
app.get('/api/products', async (req, res) => {
  try {
    const products = await prisma.product.findMany();
    res.json(products);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.get('/api/gallery', async (req, res) => {
  try {
    const gallery = await prisma.gallery.findMany();
    res.json(gallery);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.get('/api/testimonials', async (req, res) => {
  try {
    const testimonials = await prisma.testimonial.findMany({ where: { active: true } });
    res.json(testimonials);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.get('/api/testimonials/active', async (req, res) => {
  try {
    const testimonials = await prisma.testimonial.findMany({ where: { active: true } });
    res.json(testimonials);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.get('/api/formations', async (req, res) => {
  try {
    const formations = await prisma.formation.findMany();
    res.json(formations);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.post('/api/messages', async (req, res) => {
  try {
    const message = await prisma.message.create({ data: { ...req.body, read: false } });
    res.status(201).json({ message: 'Message envoyé', id: message.id });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ============================================================
// ✅ AUTHENTIFICATION UTILISATEURS
// ============================================================

// Inscription
app.post('/api/register', async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Champs obligatoires manquants' });
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ message: 'Cet email est déjà utilisé' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { name, email, password: hashedPassword, phone: phone || null, role: 'client', status: 'active' },
    });

    const { password: _, ...userWithoutPassword } = user;
    res.status(201).json({ message: 'Inscription réussie', user: userWithoutPassword });
  } catch (error) {
    console.error('❌ Erreur register:', error);
    res.status(500).json({ message: 'Erreur serveur', detail: error.message });
  }
});

// Connexion
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) return res.status(401).json({ message: 'Email ou mot de passe incorrect' });

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) return res.status(401).json({ message: 'Email ou mot de passe incorrect' });

    if (user.status !== 'active') return res.status(403).json({ message: 'Compte désactivé' });

    await prisma.user.update({ where: { id: user.id }, data: { lastLogin: new Date() } });

    const { password: _, ...userWithoutPassword } = user;
    const token = Buffer.from(JSON.stringify({ id: user.id, email: user.email, role: user.role })).toString('base64');

    res.json({ token, user: userWithoutPassword, message: 'Connexion réussie' });
  } catch (error) {
    console.error('❌ Erreur login:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// Profil utilisateur
app.get('/api/profile', async (req, res) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'Non autorisé' });

  try {
    const decoded = JSON.parse(Buffer.from(token, 'base64').toString());
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, name: true, email: true, role: true, phone: true, avatar: true, createdAt: true },
    });
    res.json(user);
  } catch {
    res.status(401).json({ message: 'Token invalide' });
  }
});

// Modifier son profil
app.put('/api/profile', async (req, res) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'Non autorisé' });

  try {
    const decoded = JSON.parse(Buffer.from(token, 'base64').toString());
    const { name, email, phone } = req.body;
    const user = await prisma.user.update({
      where: { id: decoded.id },
      data: { name, email, phone },
      select: { id: true, name: true, email: true, role: true, phone: true, avatar: true, createdAt: true },
    });
    res.json(user);
  } catch {
    res.status(401).json({ message: 'Token invalide' });
  }
});

// Commandes du client
app.get('/api/client/orders', async (req, res) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'Non autorisé' });

  try {
    const decoded = JSON.parse(Buffer.from(token, 'base64').toString());
    const orders = await prisma.order.findMany({
      where: { customerEmail: decoded.email },
      orderBy: { createdAt: 'desc' },
    });
    res.json(orders);
  } catch {
    res.status(401).json({ message: 'Token invalide' });
  }
});

// ============================================================
// ✅ KKIAPAY PAYMENT — (dédupliqué, une seule route)
// ============================================================
app.post('/api/payment/verify', async (req, res) => {
  const { transactionId } = req.body;

  try {
    const response = await fetch('https://api-sandbox.kkiapay.me/api/v1/transactions/status', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-private-key': process.env.KKIAPAY_PRIVATE_KEY,
        'x-secret-key': process.env.KKIAPAY_SECRET,
      },
      body: JSON.stringify({ transactionId }),
    });

    const data = await response.json();

    if (data.status === 'SUCCESS') {
      const order = await prisma.order.create({
        data: {
          customerName: data.customerName || 'Client',
          customerEmail: data.customerEmail || '',
          customerPhone: data.customerPhone || '',
          address: 'Bénin',
          total: data.amount,
          status: 'paid',
          items: JSON.stringify([]),
        },
      });
      res.json({ success: true, order, transaction: data });
    } else {
      res.status(400).json({ success: false, message: 'Paiement non confirmé', data });
    }
  } catch (err) {
    console.error('KKiaPay verify error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ============================================================
// ✅ DÉMARRAGE DU SERVEUR
// ============================================================
app.listen(PORT, () => {
  console.log(`✅ Backend AFI Collection sur http://localhost:${PORT}`);
  console.log(`🏓 Keep-alive activé — ping toutes les 14 minutes vers ${SELF_URL}/api/health`);
});
