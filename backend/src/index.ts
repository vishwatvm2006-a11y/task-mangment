import express from 'express';
import cors from 'cors';
import http from 'http';
import dotenv from 'dotenv';
import authRoutes from './routes/auth';
import taskRoutes from './routes/tasks';
import { getDb } from './config/database';
import { initWebSocketServer } from './services/websocket';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({
  origin: '*', // Dynamic CORS for testing environments
  credentials: true
}));

app.use(express.json());

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date() });
});

// Create HTTP server
const server = http.createServer(app);

// Integrate WebSocket Server
initWebSocketServer(server);

// Boot server
async function startServer() {
  try {
    // Connect & migrate SQLite
    await getDb();
    console.log('SQLite Database connected and tables validated.');

    server.listen(PORT, () => {
      console.log(`[ZenTask API] Server is live on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Database bootstrap failed:', err);
    process.exit(1);
  }
}

startServer();
