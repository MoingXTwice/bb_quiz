import express from 'express';
import {
    getParticipants,
    addParticipant,
    updateParticipant,
    deleteParticipant,
    updateParticipantScore
} from '../services/storageService.js';
import { io } from '../../server.js';

const router = express.Router();

// 모든 참여자 조회
router.get('/', async (req, res) => {
    try {
        const participants = await getParticipants();
        res.json(participants);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 참여자 추가
router.post('/', async (req, res) => {
    try {
        const { nickname, photoUrl } = req.body;

        if (!nickname) {
            return res.status(400).json({ error: '닉네임은 필수입니다.' });
        }

        const participant = {
            id: `participant_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            nickname,
            photoUrl: photoUrl || null,
            score: 0,
            createdAt: new Date().toISOString()
        };

        const added = await addParticipant(participant);

        // Socket으로 브로드캐스트
        io.emit('participants:updated', await getParticipants());

        res.status(201).json(added);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 참여자 수정
router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const updates = req.body;

        const updated = await updateParticipant(id, updates);

        if (!updated) {
            return res.status(404).json({ error: '참여자를 찾을 수 없습니다.' });
        }

        // Socket으로 브로드캐스트
        io.emit('participants:updated', await getParticipants());

        res.json(updated);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 참여자 삭제
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        await deleteParticipant(id);

        // Socket으로 브로드캐스트
        io.emit('participants:updated', await getParticipants());

        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 참여자 점수 수정
router.put('/:id/score', async (req, res) => {
    try {
        const { id } = req.params;
        const { score } = req.body;

        if (typeof score !== 'number') {
            return res.status(400).json({ error: '점수는 숫자여야 합니다.' });
        }

        const updated = await updateParticipantScore(id, score);

        if (!updated) {
            return res.status(404).json({ error: '참여자를 찾을 수 없습니다.' });
        }

        // Socket으로 브로드캐스트
        io.emit('participants:updated', await getParticipants());

        res.json(updated);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

export default router;
