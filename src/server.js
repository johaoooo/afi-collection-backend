const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const sharp = require('sharp');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Configuration multer pour les images
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../public/uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5000000 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Seules les images sont autorisées'));
    }
  }
});

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Servir les images statiques
app.use('/uploads', express.static(path.join(__dirname, '../public/uploads')));
app.use('/thumbnails', express.static(path.join(__dirname, '../public/thumbnails')));

// Créer le dossier thumbnails s'il n'existe pas
const thumbDir = path.join(__dirname, '../public/thumbnails');
if (!fs.existsSync(thumbDir)) {
  fs.mkdirSync(thumbDir, { recursive: true });
}

// Fonction pour générer une miniature
async function generateThumbnail(imagePath, thumbnailPath) {
  try {
    await sharp(imagePath)
      .resize(200, 200, { fit: 'cover' })
      .jpeg({ quality: 80 })
      .toFile(thumbnailPath);
    return true;
  } catch (err) {
    console.error('Erreur génération miniature:', err);
    return false;
  }
}

// Chemins des fichiers JSON
const dataPath = path.join(__dirname, '../data');
const productsFile = path.join(dataPath, 'products.json');
const newsFile = path.join(dataPath, 'news.json');
const formationsFile = path.join(dataPath, 'formations.json');

// Fonctions de lecture/écriture
const readData = (filePath) => {
  try {
    const data = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    console.error(`Erreur lecture ${filePath}:`, err);
    return [];
  }
};

const writeData = (filePath, data) => {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
};

// ============ ROUTES PRODUITS ============
app.get('/api/products', (req, res) => {
  const products = readData(productsFile);
  res.json(products);
});

app.get('/api/products/:id', (req, res) => {
  const products = readData(productsFile);
  const product = products.find(p => p.id === parseInt(req.params.id));
  if (!product) return res.status(404).json({ error: 'Produit non trouvé' });
  res.json(product);
});

app.post('/api/products', upload.single('image'), async (req, res) => {
  const products = readData(productsFile);
  
  let imagePath = null;
  let thumbnailPath = null;
  
  if (req.file) {
    imagePath = `/uploads/${req.file.filename}`;
    const fullImagePath = path.join(__dirname, '../public/uploads', req.file.filename);
    const thumbFilename = 'thumb-' + req.file.filename.replace(/\.[^/.]+$/, '.jpg');
    const fullThumbPath = path.join(__dirname, '../public/thumbnails', thumbFilename);
    
    await generateThumbnail(fullImagePath, fullThumbPath);
    thumbnailPath = `/thumbnails/${thumbFilename}`;
  }
  
  const newProduct = {
    id: products.length > 0 ? Math.max(...products.map(p => p.id)) + 1 : 1,
    ...req.body,
    price: parseInt(req.body.price),
    popularity: parseInt(req.body.popularity) || 0,
    image: imagePath,
    thumbnail: thumbnailPath
  };
  products.push(newProduct);
  writeData(productsFile, products);
  res.status(201).json(newProduct);
});

app.put('/api/products/:id', upload.single('image'), async (req, res) => {
  let products = readData(productsFile);
  const index = products.findIndex(p => p.id === parseInt(req.params.id));
  if (index === -1) return res.status(404).json({ error: 'Produit non trouvé' });
  
  let imagePath = products[index].image;
  let thumbnailPath = products[index].thumbnail;
  
  if (req.file) {
    // Supprimer l'ancienne image si elle existe
    if (products[index].image) {
      const oldImagePath = path.join(__dirname, '../public', products[index].image);
      if (fs.existsSync(oldImagePath)) {
        fs.unlinkSync(oldImagePath);
      }
      const oldThumbPath = path.join(__dirname, '../public', products[index].thumbnail);
      if (fs.existsSync(oldThumbPath)) {
        fs.unlinkSync(oldThumbPath);
      }
    }
    
    imagePath = `/uploads/${req.file.filename}`;
    const fullImagePath = path.join(__dirname, '../public/uploads', req.file.filename);
    const thumbFilename = 'thumb-' + req.file.filename.replace(/\.[^/.]+$/, '.jpg');
    const fullThumbPath = path.join(__dirname, '../public/thumbnails', thumbFilename);
    
    await generateThumbnail(fullImagePath, fullThumbPath);
    thumbnailPath = `/thumbnails/${thumbFilename}`;
  }
  
  const updatedProduct = {
    ...products[index],
    ...req.body,
    price: parseInt(req.body.price),
    popularity: parseInt(req.body.popularity) || products[index].popularity,
    image: imagePath,
    thumbnail: thumbnailPath
  };
  
  products[index] = updatedProduct;
  writeData(productsFile, products);
  res.json(products[index]);
});

app.delete('/api/products/:id', (req, res) => {
  let products = readData(productsFile);
  const productToDelete = products.find(p => p.id === parseInt(req.params.id));
  if (productToDelete) {
    if (productToDelete.image) {
      const imagePath = path.join(__dirname, '../public', productToDelete.image);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }
    if (productToDelete.thumbnail) {
      const thumbPath = path.join(__dirname, '../public', productToDelete.thumbnail);
      if (fs.existsSync(thumbPath)) {
        fs.unlinkSync(thumbPath);
      }
    }
  }
  const newProducts = products.filter(p => p.id !== parseInt(req.params.id));
  writeData(productsFile, newProducts);
  res.json({ message: 'Produit supprimé' });
});

// ============ ROUTES ACTUALITÉS ============
app.get('/api/news', (req, res) => {
  const news = readData(newsFile);
  res.json(news);
});

app.post('/api/news', (req, res) => {
  const news = readData(newsFile);
  const newNews = {
    id: news.length > 0 ? Math.max(...news.map(n => n.id)) + 1 : 1,
    ...req.body
  };
  news.push(newNews);
  writeData(newsFile, news);
  res.status(201).json(newNews);
});

app.delete('/api/news/:id', (req, res) => {
  let news = readData(newsFile);
  const newNews = news.filter(n => n.id !== parseInt(req.params.id));
  writeData(newsFile, newNews);
  res.json({ message: 'Actualité supprimée' });
});

// ============ ROUTES FORMATIONS ============
app.get('/api/formations', (req, res) => {
  const formations = readData(formationsFile);
  res.json(formations);
});

// Route de test
app.get('/api/test', (req, res) => {
  res.json({ message: 'API AFI Collection fonctionne !' });
});

// Démarrer le serveur
app.listen(PORT, () => {
  console.log(`✅ Serveur démarré sur http://localhost:${PORT}`);
  console.log(`📡 API test: http://localhost:${PORT}/api/test`);
  console.log(`📦 API produits: http://localhost:${PORT}/api/products`);
});

// ============ ROUTES TÉMOIGNAGES ============
const testimonialsFile = path.join(dataPath, 'testimonials.json');

app.get('/api/testimonials', (req, res) => {
  const testimonials = readData(testimonialsFile);
  res.json(testimonials);
});

app.get('/api/testimonials/active', (req, res) => {
  const testimonials = readData(testimonialsFile);
  const activeTestimonials = testimonials.filter(t => t.active === true).sort((a, b) => a.order - b.order);
  res.json(activeTestimonials);
});

app.post('/api/testimonials', (req, res) => {
  const testimonials = readData(testimonialsFile);
  const newTestimonial = {
    id: testimonials.length > 0 ? Math.max(...testimonials.map(t => t.id)) + 1 : 1,
    ...req.body,
    active: true,
    order: testimonials.length + 1
  };
  testimonials.push(newTestimonial);
  writeData(testimonialsFile, testimonials);
  res.status(201).json(newTestimonial);
});

app.put('/api/testimonials/:id', (req, res) => {
  let testimonials = readData(testimonialsFile);
  const index = testimonials.findIndex(t => t.id === parseInt(req.params.id));
  if (index === -1) return res.status(404).json({ error: 'Témoignage non trouvé' });
  testimonials[index] = { ...testimonials[index], ...req.body };
  writeData(testimonialsFile, testimonials);
  res.json(testimonials[index]);
});

app.delete('/api/testimonials/:id', (req, res) => {
  let testimonials = readData(testimonialsFile);
  const newTestimonials = testimonials.filter(t => t.id !== parseInt(req.params.id));
  writeData(testimonialsFile, newTestimonials);
  res.json({ message: 'Témoignage supprimé' });
});

// ============ ROUTES COMMANDES ============
const ordersFile = path.join(dataPath, 'orders.json');

// Générer un numéro de commande unique
const generateOrderNumber = () => {
  const year = new Date().getFullYear();
  const orders = readData(ordersFile);
  const lastOrder = orders[orders.length - 1];
  let nextNum = 1;
  if (lastOrder) {
    const lastNum = parseInt(lastOrder.orderNumber.split('-')[2]);
    nextNum = lastNum + 1;
  }
  return `AFI-${year}-${String(nextNum).padStart(4, '0')}`;
};

// GET - Récupérer toutes les commandes
app.get('/api/orders', (req, res) => {
  const orders = readData(ordersFile);
  res.json(orders);
});

// GET - Récupérer une commande par ID
app.get('/api/orders/:id', (req, res) => {
  const orders = readData(ordersFile);
  const order = orders.find(o => o.id === parseInt(req.params.id));
  if (!order) return res.status(404).json({ error: 'Commande non trouvée' });
  res.json(order);
});

// POST - Créer une nouvelle commande
app.post('/api/orders', (req, res) => {
  const orders = readData(ordersFile);
  const newOrder = {
    id: orders.length > 0 ? Math.max(...orders.map(o => o.id)) + 1 : 1,
    orderNumber: generateOrderNumber(),
    ...req.body,
    status: 'pending',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  orders.push(newOrder);
  writeData(ordersFile, orders);
  res.status(201).json(newOrder);
});

// PUT - Mettre à jour le statut d'une commande
app.put('/api/orders/:id/status', (req, res) => {
  let orders = readData(ordersFile);
  const index = orders.findIndex(o => o.id === parseInt(req.params.id));
  if (index === -1) return res.status(404).json({ error: 'Commande non trouvée' });
  
  orders[index].status = req.body.status;
  orders[index].updatedAt = new Date().toISOString();
  writeData(ordersFile, orders);
  res.json(orders[index]);
});

// DELETE - Supprimer une commande
app.delete('/api/orders/:id', (req, res) => {
  let orders = readData(ordersFile);
  const newOrders = orders.filter(o => o.id !== parseInt(req.params.id));
  writeData(ordersFile, newOrders);
  res.json({ message: 'Commande supprimée' });
});

// ============ ROUTES GALERIE ============
const galleryFile = path.join(dataPath, 'gallery.json');

app.get('/api/gallery', (req, res) => {
  const gallery = readData(galleryFile);
  res.json(gallery);
});

app.get('/api/gallery/category/:category', (req, res) => {
  const gallery = readData(galleryFile);
  const filtered = gallery.filter(item => item.category === req.params.category);
  res.json(filtered);
});

app.post('/api/gallery', (req, res) => {
  const gallery = readData(galleryFile);
  const newItem = {
    id: gallery.length > 0 ? Math.max(...gallery.map(i => i.id)) + 1 : 1,
    ...req.body,
    likes: 0,
    date: new Date().getFullYear().toString()
  };
  gallery.push(newItem);
  writeData(galleryFile, gallery);
  res.status(201).json(newItem);
});

app.put('/api/gallery/:id/like', (req, res) => {
  let gallery = readData(galleryFile);
  const index = gallery.findIndex(i => i.id === parseInt(req.params.id));
  if (index === -1) return res.status(404).json({ error: 'Image non trouvée' });
  gallery[index].likes = (gallery[index].likes || 0) + 1;
  writeData(galleryFile, gallery);
  res.json(gallery[index]);
});

app.delete('/api/gallery/:id', (req, res) => {
  let gallery = readData(galleryFile);
  const newGallery = gallery.filter(i => i.id !== parseInt(req.params.id));
  writeData(galleryFile, newGallery);
  res.json({ message: 'Image supprimée' });
});

// ============ ROUTES ÉVÉNEMENTS ============
const eventsFile = path.join(dataPath, 'events.json');

app.get('/api/events', (req, res) => {
  const events = readData(eventsFile);
  res.json(events);
});

app.get('/api/events/year/:year', (req, res) => {
  const events = readData(eventsFile);
  const filtered = events.filter(e => e.year === parseInt(req.params.year));
  res.json(filtered);
});

app.get('/api/events/type/:type', (req, res) => {
  const events = readData(eventsFile);
  const filtered = events.filter(e => e.type === req.params.type);
  res.json(filtered);
});

app.post('/api/events', (req, res) => {
  const events = readData(eventsFile);
  const newEvent = {
    id: events.length > 0 ? Math.max(...events.map(e => e.id)) + 1 : 1,
    ...req.body
  };
  events.push(newEvent);
  writeData(eventsFile, events);
  res.status(201).json(newEvent);
});

app.put('/api/events/:id', (req, res) => {
  let events = readData(eventsFile);
  const index = events.findIndex(e => e.id === parseInt(req.params.id));
  if (index === -1) return res.status(404).json({ error: 'Événement non trouvé' });
  events[index] = { ...events[index], ...req.body };
  writeData(eventsFile, events);
  res.json(events[index]);
});

app.delete('/api/events/:id', (req, res) => {
  let events = readData(eventsFile);
  const newEvents = events.filter(e => e.id !== parseInt(req.params.id));
  writeData(eventsFile, newEvents);
  res.json({ message: 'Événement supprimé' });
});

// ============ ROUTES MESSAGES DE CONTACT ============
const messagesFile = path.join(dataPath, 'messages.json');

// GET - Récupérer tous les messages
app.get('/api/messages', (req, res) => {
  const messages = readData(messagesFile);
  res.json(messages);
});

// POST - Envoyer un message
app.post('/api/messages', (req, res) => {
  const messages = readData(messagesFile);
  const newMessage = {
    id: messages.length > 0 ? Math.max(...messages.map(m => m.id)) + 1 : 1,
    ...req.body,
    isRead: false,
    createdAt: new Date().toISOString()
  };
  messages.push(newMessage);
  writeData(messagesFile, messages);
  res.status(201).json(newMessage);
});

// PUT - Marquer un message comme lu
app.put('/api/messages/:id/read', (req, res) => {
  let messages = readData(messagesFile);
  const index = messages.findIndex(m => m.id === parseInt(req.params.id));
  if (index === -1) return res.status(404).json({ error: 'Message non trouvé' });
  messages[index].isRead = true;
  writeData(messagesFile, messages);
  res.json(messages[index]);
});

// DELETE - Supprimer un message
app.delete('/api/messages/:id', (req, res) => {
  let messages = readData(messagesFile);
  const newMessages = messages.filter(m => m.id !== parseInt(req.params.id));
  writeData(messagesFile, newMessages);
  res.json({ message: 'Message supprimé' });
});
