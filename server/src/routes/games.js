import express from 'express';
import {
    getGameState,
    resetGameState,
    getAllState
} from '../services/storageService.js';

const router = express.Router();

// 현재 게임 상태 조회
router.get('/state', async (req, res) => {
    try {
        const state = await getAllState();
        res.json(state);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 게임 리셋
router.post('/reset', async (req, res) => {
    try {
        const newState = await resetGameState();
        res.json(newState);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

export default router;
