import express from 'express';
import multer from 'multer';
import sharp from 'sharp';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs/promises';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

// Multer 설정
const storage = multer.memoryStorage();
const upload = multer({
    storage,
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB 제한
    },
    fileFilter: (req, file, cb) => {
        const allowedTypes = /jpeg|jpg|png|gif|webp/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype);

        if (extname && mimetype) {
            cb(null, true);
        } else {
            cb(new Error('이미지 파일만 업로드 가능합니다. (jpeg, jpg, png, gif, webp)'));
        }
    }
});

// 이미지 업로드
router.post('/', upload.single('image'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: '파일이 없습니다.' });
        }

        // 고유 파일명 생성
        const filename = `${Date.now()}_${Math.random().toString(36).substr(2, 9)}.jpg`;
        const uploadsDir = path.join(__dirname, '../../uploads');
        const filepath = path.join(uploadsDir, filename);

        // uploads 디렉토리가 없으면 생성
        try {
            await fs.access(uploadsDir);
        } catch {
            await fs.mkdir(uploadsDir, { recursive: true });
        }

        // Sharp로 이미지 리사이징 및 최적화
        await sharp(req.file.buffer)
            .resize(500, 500, {
                fit: 'cover',
                position: 'center'
            })
            .jpeg({ quality: 85 })
            .toFile(filepath);

        // URL 반환
        const imageUrl = `/uploads/${filename}`;

        res.json({
            success: true,
            url: imageUrl,
            filename
        });
    } catch (error) {
        console.error('이미지 업로드 오류:', error);
        res.status(500).json({ error: error.message });
    }
});

export default router;
