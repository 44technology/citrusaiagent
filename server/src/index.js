import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { authMiddleware } from './middleware/auth.js';
import authRoutes from './routes/auth.js';
import contactRoutes from './routes/contacts.js';
import campaignRoutes from './routes/campaigns.js';
import uploadRoutes from './routes/upload.js';
import shipmentRoutes from './routes/shipments.js';
import orderRoutes from './routes/orders.js';
import accountingRoutes from './routes/accounting.js';
import userRoutes from './routes/users.js';
import paymentRoutes from './routes/payments.js';
import documentRoutes from './routes/documents.js';
import emailRoutes from './routes/email.js';
import vendorPackageRoutes from './routes/vendorPackages.js';
import portRoutes from './routes/ports.js';
import customerProgramRoutes from './routes/customerPrograms.js';
import followUpRoutes from './routes/followUps.js';
import fxRoutes from './routes/fx.js';
import carrierRoutes from './routes/carriers.js';
import aosRoutes from './routes/aos.js';
import productRoutes from './routes/products.js';
import orderRequestRoutes from './routes/orderRequests.js';
import marketDataRoutes from './routes/marketData.js';
import { restrictMarketRole } from './middleware/marketRole.js';
import priceListRoutes from './routes/priceLists.js';
import { startMarketDataScheduler } from './services/marketData.js';
import publicOrderRequestRoutes from './routes/publicOrderRequests.js';

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
  origin: true,
  credentials: true
}));
app.use(express.json());

// Auth routes (before middleware)
app.use('/api/auth', authRoutes);

// Health check (public)
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Webhook (public — called by Bland.ai)
app.post('/api/campaigns/webhook', (await import('./controllers/campaignController.js')).handleBlandWebhook);

// Customer order-request links (public — no login, reached via a token URL)
app.use('/api/public/order-requests', publicOrderRequestRoutes);

// Auth middleware for all other /api routes
app.use('/api', authMiddleware);
app.use('/api', restrictMarketRole);

// Protected routes
app.use('/api/contacts', contactRoutes);
app.use('/api/campaigns', campaignRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/shipments', shipmentRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/accounting', accountingRoutes);
app.use('/api/users', userRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/email',    emailRoutes);
app.use('/api/vendor-packages', vendorPackageRoutes);
app.use('/api/ports', portRoutes);
app.use('/api/customer-programs', customerProgramRoutes);
app.use('/api/follow-ups', followUpRoutes);
app.use('/api/fx', fxRoutes);
app.use('/api/price-lists', priceListRoutes);
app.use('/api/carriers', carrierRoutes);
app.use('/api/aos', aosRoutes);
app.use('/api/products', productRoutes);
app.use('/api/order-requests', orderRequestRoutes);
app.use('/api/market-data', marketDataRoutes);

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🍊 Citrus AI Caller server running on port ${PORT}`);
  startMarketDataScheduler();
});
