import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { setupSocket } from './src/socket.js';
import participantsRouter from './src/routes/participants.js';
import gamesRouter from './src/routes/games.js';
import uploadRouter from './src/routes/upload.js';
import { initStorage } from './src/services/storageService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*', // 같은 WiFi의 모든 기기에서 접속 허용
    methods: ['GET', 'POST', 'PUT', 'DELETE']
  }
});

// 미들웨어
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 정적 파일 제공 (업로드된 이미지)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// 라우트
app.use('/api/participants', participantsRouter);
app.use('/api/games', gamesRouter);
app.use('/api/upload', uploadRouter);

// 헬스체크
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Socket.io 설정
setupSocket(io);

// 스토리지 초기화
await initStorage();

const PORT = process.env.PORT || 3000;

httpServer.listen(PORT, () => {
  console.log(`🚀 서버가 포트 ${PORT}에서 실행 중입니다.`);
  console.log(`📡 Socket.io 서버 준비 완료`);
});

export { io };
