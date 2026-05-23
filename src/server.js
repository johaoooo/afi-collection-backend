const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const prisma = require('./db');

dotenv.config();
const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:5173'] }));
app.use(express.json());

// ============ AUTHENTIFICATION ADMIN ============
const authAdmin = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (token === 'admin-secret-token-2026') next();
  else res.status(401).json({ message: 'Non autorisé' });
};

app.post('/api/admin/login', (req, res) => {
  const { email, password } = req.body;
  if (email === 'admin@afi-collection.com' && password === 'admin123') {
    res.json({ token: 'admin-secret-token-2026', user: { name: 'Admin', email, role: 'admin' } });
  } else res.status(401).json({ message: 'Erreur' });
});

// ============ ROUTES PRODUITS ============
app.get('/api/admin/products', authAdmin, async (req, res) => {
  const products = await prisma.product.findMany();
  res.json(products);
});

app.post('/api/admin/products', authAdmin, async (req, res) => {
  const product = await prisma.product.create({ data: req.body });
  res.status(201).json(product);
});

app.put('/api/admin/products/:id', authAdmin, async (req, res) => {
  const id = parseInt(req.params.id);
  const product = await prisma.product.update({ where: { id }, data: req.body });
  res.json(product);
});

app.delete('/api/admin/products/:id', authAdmin, async (req, res) => {
  const id = parseInt(req.params.id);
  await prisma.product.delete({ where: { id } });
  res.json({ message: 'Supprimé' });
});

// ============ ROUTES GALERIE ============
app.get('/api/admin/gallery', authAdmin, async (req, res) => {
  const gallery = await prisma.gallery.findMany();
  res.json(gallery);
});

app.post('/api/admin/gallery', authAdmin, async (req, res) => {
  const item = await prisma.gallery.create({ data: req.body });
  res.status(201).json(item);
});

app.put('/api/admin/gallery/:id', authAdmin, async (req, res) => {
  const id = parseInt(req.params.id);
  const item = await prisma.gallery.update({ where: { id }, data: req.body });
  res.json(item);
});

app.delete('/api/admin/gallery/:id', authAdmin, async (req, res) => {
  const id = parseInt(req.params.id);
  await prisma.gallery.delete({ where: { id } });
  res.json({ message: 'Supprimé' });
});

// ============ ROUTES DONS ============
app.get('/api/admin/donations', authAdmin, async (req, res) => {
  const donations = await prisma.donation.findMany();
  res.json(donations);
});

app.post('/api/admin/donations', authAdmin, async (req, res) => {
  const donation = await prisma.donation.create({ data: req.body });
  res.status(201).json(donation);
});

app.put('/api/admin/donations/:id', authAdmin, async (req, res) => {
  const id = parseInt(req.params.id);
  const donation = await prisma.donation.update({ where: { id }, data: req.body });
  res.json(donation);
});

app.delete('/api/admin/donations/:id', authAdmin, async (req, res) => {
  const id = parseInt(req.params.id);
  await prisma.donation.delete({ where: { id } });
  res.json({ message: 'Supprimé' });
});

// ============ ROUTES TÉMOIGNAGES ============
app.get('/api/admin/testimonials', authAdmin, async (req, res) => {
  const testimonials = await prisma.testimonial.findMany();
  res.json(testimonials);
});

app.post('/api/admin/testimonials', authAdmin, async (req, res) => {
  const testimonial = await prisma.testimonial.create({ data: req.body });
  res.status(201).json(testimonial);
});

app.put('/api/admin/testimonials/:id', authAdmin, async (req, res) => {
  const id = parseInt(req.params.id);
  const testimonial = await prisma.testimonial.update({ where: { id }, data: req.body });
  res.json(testimonial);
});

app.delete('/api/admin/testimonials/:id', authAdmin, async (req, res) => {
  const id = parseInt(req.params.id);
  await prisma.testimonial.delete({ where: { id } });
  res.json({ message: 'Supprimé' });
});

// ============ ROUTES FORMATIONS/ÉVÉNEMENTS ============
app.get('/api/admin/formations', authAdmin, async (req, res) => {
  const formations = await prisma.formation.findMany();
  res.json(formations);
});

app.post('/api/admin/formations', authAdmin, async (req, res) => {
  const formation = await prisma.formation.create({ data: req.body });
  res.status(201).json(formation);
});

app.put('/api/admin/formations/:id', authAdmin, async (req, res) => {
  const id = parseInt(req.params.id);
  const formation = await prisma.formation.update({ where: { id }, data: req.body });
  res.json(formation);
});

app.delete('/api/admin/formations/:id', authAdmin, async (req, res) => {
  const id = parseInt(req.params.id);
  await prisma.formation.delete({ where: { id } });
  res.json({ message: 'Supprimé' });
});

// ============ ROUTES MESSAGES ============
app.get('/api/admin/messages', authAdmin, async (req, res) => {
  const messages = await prisma.message.findMany({ orderBy: { createdAt: 'desc' } });
  res.json(messages);
});

app.put('/api/admin/messages/:id', authAdmin, async (req, res) => {
  const id = parseInt(req.params.id);
  const message = await prisma.message.update({ where: { id }, data: { read: req.body.read } });
  res.json(message);
});

app.delete('/api/admin/messages/:id', authAdmin, async (req, res) => {
  const id = parseInt(req.params.id);
  await prisma.message.delete({ where: { id } });
  res.json({ message: 'Supprimé' });
});

// ============ ROUTES PUBLIQUES ============
app.get('/api/products', async (req, res) => {
  const products = await prisma.product.findMany();
  res.json(products);
});

app.get('/api/gallery', async (req, res) => {
  const gallery = await prisma.gallery.findMany();
  res.json(gallery);
});

app.get('/api/testimonials', async (req, res) => {
  const testimonials = await prisma.testimonial.findMany({ where: { active: true } });
  res.json(testimonials);
});

app.get('/api/formations', async (req, res) => {
  const formations = await prisma.formation.findMany();
  res.json(formations);
});

app.post('/api/messages', async (req, res) => {
  const message = await prisma.message.create({ data: { ...req.body, read: false } });
  res.status(201).json({ message: 'Message envoyé', id: message.id });
});

// ============ DÉMARRAGE ============
app.listen(PORT, () => console.log(`✅ Backend sur http://localhost:${PORT}`));

// ============ AUTHENTIFICATION UTILISATEURS ============

// Inscription
app.post('/api/register', async (req, res) => {
  const { name, email, password, phone } = req.body;
  
  // Vérifier si l'utilisateur existe déjà
  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    return res.status(400).json({ message: "Cet email est déjà utilisé" });
  }
  
  // Créer l'utilisateur (mot de passe en clair pour le moment, à hasher plus tard)
  const user = await prisma.user.create({
    data: {
      name,
      email,
      password,
      phone,
      role: "client",
      status: "active"
    }
  });
  
  const { password: _, ...userWithoutPassword } = user;
  res.status(201).json({ message: "Inscription réussie", user: userWithoutPassword });
});

// Connexion
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  
  const user = await prisma.user.findUnique({ where: { email } });
  
  if (!user || user.password !== password) {
    return res.status(401).json({ message: "Email ou mot de passe incorrect" });
  }
  
  if (user.status !== "active") {
    return res.status(403).json({ message: "Compte désactivé" });
  }
  
  // Mettre à jour la dernière connexion
  await prisma.user.update({
    where: { id: user.id },
    data: { lastLogin: new Date() }
  });
  
  const { password: _, ...userWithoutPassword } = user;
  const token = Buffer.from(JSON.stringify({ id: user.id, email: user.email, role: user.role })).toString('base64');
  
  res.json({ token, user: userWithoutPassword, message: "Connexion réussie" });
});

// Obtenir son profil
app.get('/api/profile', async (req, res) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: "Non autorisé" });
  
  try {
    const decoded = JSON.parse(Buffer.from(token, 'base64').toString());
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, name: true, email: true, role: true, phone: true, avatar: true, createdAt: true }
    });
    res.json(user);
  } catch {
    res.status(401).json({ message: "Token invalide" });
  }
});

// ============ ROUTES UTILISATEURS (ADMIN) ============
app.get('/api/admin/users', authAdmin, async (req, res) => {
  const users = await prisma.user.findMany({
    select: { id: true, name: true, email: true, role: true, status: true, phone: true, createdAt: true, lastLogin: true }
  });
  res.json(users);
});

app.post('/api/admin/users', authAdmin, async (req, res) => {
  const { name, email, password, phone, role, status } = req.body;
  const user = await prisma.user.create({
    data: { name, email, password: password || 'temp123', phone, role: role || 'client', status: status || 'active' }
  });
  const { password: _, ...userWithoutPassword } = user;
  res.status(201).json(userWithoutPassword);
});

app.put('/api/admin/users/:id', authAdmin, async (req, res) => {
  const id = parseInt(req.params.id);
  const { name, email, phone, role, status, password } = req.body;
  const data = { name, email, phone, role, status };
  if (password && password.length > 0) data.password = password;
  const user = await prisma.user.update({ where: { id }, data });
  const { password: _, ...userWithoutPassword } = user;
  res.json(userWithoutPassword);
});

app.delete('/api/admin/users/:id', authAdmin, async (req, res) => {
  const id = parseInt(req.params.id);
  await prisma.user.delete({ where: { id } });
  res.json({ message: 'Utilisateur supprimé' });
});

// ============ MIDDLEWARE DE VÉRIFICATION DES RÔLES ============
const checkRole = (allowedRoles) => {
  return async (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ message: "Non autorisé" });
    
    try {
      const decoded = JSON.parse(Buffer.from(token, 'base64').toString());
      const user = await prisma.user.findUnique({ where: { id: decoded.id } });
      
      if (!user || !allowedRoles.includes(user.role)) {
        return res.status(403).json({ message: "Accès interdit" });
      }
      req.user = user;
      next();
    } catch {
      res.status(401).json({ message: "Token invalide" });
    }
  };
};

// Routes protégées par rôle
app.get('/api/admin/users', checkRole(['admin', 'super_admin']), async (req, res) => {
  const users = await prisma.user.findMany();
  res.json(users);
});

app.get('/api/admin/products', checkRole(['admin', 'manager', 'editor']), async (req, res) => {
  const products = await prisma.product.findMany();
  res.json(products);
});

app.get('/api/admin/orders', checkRole(['admin', 'manager']), async (req, res) => {
  const orders = await prisma.order.findMany();
  res.json(orders);
});

// ============ ROUTES CLIENT ============
// Obtenir son profil
app.get('/api/profile', async (req, res) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: "Non autorisé" });
  
  try {
    const decoded = JSON.parse(Buffer.from(token, 'base64').toString());
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, name: true, email: true, role: true, phone: true, avatar: true, createdAt: true }
    });
    res.json(user);
  } catch {
    res.status(401).json({ message: "Token invalide" });
  }
});

// Modifier son profil
app.put('/api/profile', async (req, res) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: "Non autorisé" });
  
  try {
    const decoded = JSON.parse(Buffer.from(token, 'base64').toString());
    const { name, email, phone } = req.body;
    const user = await prisma.user.update({
      where: { id: decoded.id },
      data: { name, email, phone },
      select: { id: true, name: true, email: true, role: true, phone: true, avatar: true, createdAt: true }
    });
    res.json(user);
  } catch {
    res.status(401).json({ message: "Token invalide" });
  }
});

// Commandes du client
app.get('/api/client/orders', async (req, res) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: "Non autorisé" });
  
  try {
    const decoded = JSON.parse(Buffer.from(token, 'base64').toString());
    const orders = await prisma.order.findMany({
      where: { customerEmail: decoded.email },
      orderBy: { createdAt: 'desc' }
    });
    res.json(orders);
  } catch {
    res.status(401).json({ message: "Token invalide" });
  }
});

// ============ ROUTES ADMIN MANQUANTES ============
app.get('/api/admin/categories', authAdmin, async (req, res) => {
  const categories = await prisma.category.findMany();
  res.json(categories);
});

app.get('/api/admin/settings', authAdmin, async (req, res) => {
  const settings = await prisma.setting.findMany();
  const settingsObj = {};
  settings.forEach(s => { settingsObj[s.key] = s.value; });
  res.json(settingsObj);
});

app.put('/api/admin/settings', authAdmin, async (req, res) => {
  for (const [key, value] of Object.entries(req.body)) {
    await prisma.setting.upsert({
      where: { key },
      update: { value: value.toString() },
      create: { key, value: value.toString() }
    });
  }
  res.json({ message: "Paramètres mis à jour" });
});

// Route racine pour tester
app.get('/', (req, res) => {
  res.json({ message: 'API AFI Collection en ligne', status: 'ok' });
});
