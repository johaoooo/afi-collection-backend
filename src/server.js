const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
dotenv.config();
const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:5173'] }));
app.use(express.json());

// Données
let products = [
  { id: 1, name: "Sac Élégance", price: 25000, category: "sac", icon: "👜", description: "Sac macramé", stock: 10, youtubeUrl: "", cloudinaryImage: "" }
];
let gallery = [];
let donations = [];
let news = [];
let orders = [];
let users = [{ id: 1, name: "Admin", email: "admin@afi-collection.com", role: "admin" }];
let messages = [];
let testimonials = [];
let videoUrl = "";
let formations = [];
let settings = {
  siteName: "AFI Collection", contactEmail: "contact@afi-collection.com",
  contactPhone: "+229 01 96 06 22 87", contactAddress: "Zoundja",
  primaryColor: "#008753", donationMessage: "Soutenez l'artisanat béninois", donationTarget: 1000000
};

let nextId = { products: 2, gallery: 1, donations: 1, news: 1, orders: 1, users: 2, messages: 1, testimonials: 1, formations: 1 };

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

// Routes Produits
app.get('/api/admin/products', authAdmin, (req, res) => res.json(products));
app.post('/api/admin/products', authAdmin, (req, res) => { const p = { ...req.body, id: nextId.products++ }; products.push(p); res.status(201).json(p); });
app.put('/api/admin/products/:id', authAdmin, (req, res) => { const id = parseInt(req.params.id); const i = products.findIndex(p => p.id === id); if (i !== -1) { products[i] = { ...products[i], ...req.body }; res.json(products[i]); } else res.status(404).json({}); });
app.delete('/api/admin/products/:id', authAdmin, (req, res) => { products = products.filter(p => p.id !== parseInt(req.params.id)); res.json({}); });

// Routes Galerie
app.get('/api/admin/gallery', authAdmin, (req, res) => res.json(gallery));
app.post('/api/admin/gallery', authAdmin, (req, res) => { const g = { ...req.body, id: nextId.gallery++ }; gallery.push(g); res.status(201).json(g); });
app.put('/api/admin/gallery/:id', authAdmin, (req, res) => { const id = parseInt(req.params.id); const i = gallery.findIndex(g => g.id === id); if (i !== -1) { gallery[i] = { ...gallery[i], ...req.body }; res.json(gallery[i]); } else res.status(404).json({}); });
app.delete('/api/admin/gallery/:id', authAdmin, (req, res) => { gallery = gallery.filter(g => g.id !== parseInt(req.params.id)); res.json({}); });

// Routes Dons
app.get('/api/admin/donations', authAdmin, (req, res) => res.json(donations));
app.post('/api/admin/donations', authAdmin, (req, res) => { const d = { ...req.body, id: nextId.donations++ }; donations.push(d); res.status(201).json(d); });
app.put('/api/admin/donations/:id', authAdmin, (req, res) => { const id = parseInt(req.params.id); const i = donations.findIndex(d => d.id === id); if (i !== -1) { donations[i] = { ...donations[i], ...req.body }; res.json(donations[i]); } else res.status(404).json({}); });
app.delete('/api/admin/donations/:id', authAdmin, (req, res) => { donations = donations.filter(d => d.id !== parseInt(req.params.id)); res.json({}); });

// Routes News
app.get('/api/admin/news', authAdmin, (req, res) => res.json(news));
app.post('/api/admin/news', authAdmin, (req, res) => { const n = { ...req.body, id: nextId.news++ }; news.push(n); res.status(201).json(n); });
app.put('/api/admin/news/:id', authAdmin, (req, res) => { const id = parseInt(req.params.id); const i = news.findIndex(n => n.id === id); if (i !== -1) { news[i] = { ...news[i], ...req.body }; res.json(news[i]); } else res.status(404).json({}); });
app.delete('/api/admin/news/:id', authAdmin, (req, res) => { news = news.filter(n => n.id !== parseInt(req.params.id)); res.json({}); });

// Routes Commandes
app.get('/api/admin/orders', authAdmin, (req, res) => res.json(orders));
app.put('/api/admin/orders/:id', authAdmin, (req, res) => { const o = orders.find(o => o.id === parseInt(req.params.id)); if (o) { o.status = req.body.status; res.json(o); } else res.status(404).json({}); });

// Routes Utilisateurs
app.get('/api/admin/users', authAdmin, (req, res) => res.json(users));
app.delete('/api/admin/users/:id', authAdmin, (req, res) => { users = users.filter(u => u.id !== parseInt(req.params.id)); res.json({}); });

app.put("/api/admin/messages/:id", authAdmin, (req, res) => {

  const id = parseInt(req.params.id);

  const index = messages.findIndex(m => m.id === id);

  if (index !== -1) {

    messages[index] = { ...messages[index], ...req.body };

    res.json(messages[index]);

  } else {

    res.status(404).json({});

  }

});
app.post("/api/admin/messages", authAdmin, (req, res) => {

  const newMessage = { ...req.body, id: nextId.messages++, createdAt: new Date() };

  messages.push(newMessage);

  res.status(201).json(newMessage);

});
// Routes Messages
app.get('/api/admin/messages', authAdmin, (req, res) => res.json(messages));
app.delete('/api/admin/messages/:id', authAdmin, (req, res) => { messages = messages.filter(m => m.id !== parseInt(req.params.id)); res.json({}); });

// Routes Témoignages
app.delete("/api/admin/testimonials/:id", authAdmin, (req, res) => {

  const id = parseInt(req.params.id);

  testimonials = testimonials.filter(t => t.id !== id);

  res.json({ message: "Témoignage supprimé" });

});

app.put("/api/admin/testimonials/:id", authAdmin, (req, res) => {

  const id = parseInt(req.params.id);

  const index = testimonials.findIndex(t => t.id === id);

  if (index !== -1) {

    testimonials[index] = { ...testimonials[index], ...req.body };

    res.json(testimonials[index]);

  } else {

    res.status(404).json({ message: "Témoignage non trouvé" });

  }

});
app.delete("/api/admin/testimonials/:id", authAdmin, (req, res) => { testimonials = testimonials.filter(t => t.id !== parseInt(req.params.id)); res.json({ message: "Supprimé" }); });
app.get("/api/admin/testimonial", authAdmin, (req, res) => res.json(testimonials));

app.post("/api/admin/testimonial", authAdmin, (req, res) => { const t = { ...req.body, id: nextId.testimonials++ }; testimonials.push(t); res.status(201).json(t); });
app.get('/api/admin/testimonials', authAdmin, (req, res) => res.json(testimonials));
app.post('/api/admin/testimonials', authAdmin, (req, res) => { const t = { ...req.body, id: nextId.testimonials++ }; testimonials.push(t); res.status(201).json(t); });
app.put('/api/admin/testimonials/:id', authAdmin, (req, res) => { const id = parseInt(req.params.id); const i = testimonials.findIndex(t => t.id === id); if (i !== -1) { testimonials[i] = { ...testimonials[i], ...req.body }; res.json(testimonials[i]); } else res.status(404).json({}); });
app.delete('/api/admin/testimonials/:id', authAdmin, (req, res) => { testimonials = testimonials.filter(t => t.id !== parseInt(req.params.id)); res.json({}); });

// Routes Formations
app.get('/api/admin/formations', authAdmin, (req, res) => res.json(formations));
app.post('/api/admin/formations', authAdmin, (req, res) => { const f = { ...req.body, id: nextId.formations++ }; formations.push(f); res.status(201).json(f); });
app.put('/api/admin/formations/:id', authAdmin, (req, res) => { const id = parseInt(req.params.id); const i = formations.findIndex(f => f.id === id); if (i !== -1) { formations[i] = { ...formations[i], ...req.body }; res.json(formations[i]); } else res.status(404).json({}); });
app.delete('/api/admin/formations/:id', authAdmin, (req, res) => { formations = formations.filter(f => f.id !== parseInt(req.params.id)); res.json({}); });

// Routes Paramètres
app.get('/api/admin/settings', authAdmin, (req, res) => res.json(settings));
app.put('/api/admin/settings', authAdmin, (req, res) => { settings = { ...settings, ...req.body }; res.json(settings); });

// Routes Témoignages publics
app.delete("/api/admin/testimonials/:id", authAdmin, (req, res) => {

  const id = parseInt(req.params.id);

  testimonials = testimonials.filter(t => t.id !== id);

  res.json({ message: "Témoignage supprimé" });

});

app.put("/api/admin/testimonials/:id", authAdmin, (req, res) => {

  const id = parseInt(req.params.id);

  const index = testimonials.findIndex(t => t.id === id);

  if (index !== -1) {

    testimonials[index] = { ...testimonials[index], ...req.body };

    res.json(testimonials[index]);

  } else {

    res.status(404).json({ message: "Témoignage non trouvé" });

  }

});
app.delete("/api/admin/testimonials/:id", authAdmin, (req, res) => { testimonials = testimonials.filter(t => t.id !== parseInt(req.params.id)); res.json({ message: "Supprimé" }); });
app.get("/api/admin/testimonial", authAdmin, (req, res) => res.json(testimonials));

app.post("/api/admin/testimonial", authAdmin, (req, res) => { const t = { ...req.body, id: nextId.testimonials++ }; testimonials.push(t); res.status(201).json(t); });

app.get("/api/testimonials", (req, res) => {

  const activeTestimonials = testimonials.filter(t => t.active === true);

  res.json(activeTestimonials);

});

app.get("/api/testimonials/active", (req, res) => {

  const activeTestimonials = testimonials.filter(t => t.active === true);

  res.json(activeTestimonials);

});

// Routes publiques
app.post("/api/messages", (req, res) => {

  const newMessage = { ...req.body, id: nextId.messages++, createdAt: new Date(), read: false };

  messages.push(newMessage);

  res.status(201).json({ message: "Message envoyé", id: newMessage.id });

});
app.post("/api/messages", (req, res) => {

  const newMessage = { ...req.body, id: nextId.messages++, createdAt: new Date(), read: false };

  messages.push(newMessage);

  res.status(201).json({ message: "Message envoyé avec succès", id: newMessage.id });

});
app.get("/api/formations", (req, res) => { res.json(formations); });
app.get('/api/products', (req, res) => res.json(products));
app.get('/api/gallery', (req, res) => res.json(gallery));
app.get('/api/news', (req, res) => res.json(news));
app.get('/api/donations', (req, res) => res.json(donations));

app.listen(PORT, () => console.log(`✅ Backend sur http://localhost:${PORT}`));
