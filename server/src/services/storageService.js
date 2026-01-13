import storage from 'node-persist';

// 스토리지 초기화
export async function initStorage() {
    await storage.init({
        dir: './data',
        stringify: JSON.stringify,
        parse: JSON.parse,
        encoding: 'utf8',
        logging: false,
        ttl: false,
        expiredInterval: 2 * 60 * 1000,
        forgiveParseErrors: false
    });

    // 초기 데이터 설정
    const participants = await storage.getItem('participants');
    if (!participants) {
        await storage.setItem('participants', []);
    }

    const gameState = await storage.getItem('gameState');
    if (!gameState) {
        await storage.setItem('gameState', {
            currentGame: null,
            currentQuestionId: null,
            usedQuestionIds: [],
            phase: 'ready',
            currentAnswerer: null,
            disabledParticipants: []
        });
    }

    const buzzerState = await storage.getItem('buzzerState');
    if (!buzzerState) {
        await storage.setItem('buzzerState', {
            pressed: false,
            pressedBy: null,
            timestamp: null
        });
    }

    console.log('✅ 스토리지 초기화 완료');
}

// 참여자 관리
export async function getParticipants() {
    return await storage.getItem('participants') || [];
}

export async function addParticipant(participant) {
    const participants = await getParticipants();
    participants.push(participant);
    await storage.setItem('participants', participants);
    return participant;
}

export async function updateParticipant(id, updates) {
    const participants = await getParticipants();
    const index = participants.findIndex(p => p.id === id);
    if (index === -1) return null;

    participants[index] = { ...participants[index], ...updates };
    await storage.setItem('participants', participants);
    return participants[index];
}

export async function deleteParticipant(id) {
    const participants = await getParticipants();
    const filtered = participants.filter(p => p.id !== id);
    await storage.setItem('participants', filtered);
    return true;
}

export async function updateParticipantScore(id, score) {
    return await updateParticipant(id, { score });
}

// 게임 상태 관리
export async function getGameState() {
    return await storage.getItem('gameState');
}

export async function updateGameState(updates) {
    const gameState = await getGameState();
    const newState = { ...gameState, ...updates };
    await storage.setItem('gameState', newState);
    return newState;
}

export async function resetGameState() {
    const initialState = {
        currentGame: null,
        currentQuestionId: null,
        usedQuestionIds: [],
        phase: 'ready',
        currentAnswerer: null,
        disabledParticipants: []
    };
    await storage.setItem('gameState', initialState);
    return initialState;
}

// 부저 상태 관리
export async function getBuzzerState() {
    return await storage.getItem('buzzerState');
}

export async function updateBuzzerState(updates) {
    const buzzerState = await getBuzzerState();
    const newState = { ...buzzerState, ...updates };
    await storage.setItem('buzzerState', newState);
    return newState;
}

export async function resetBuzzerState() {
    const initialState = {
        pressed: false,
        pressedBy: null,
        timestamp: null
    };
    await storage.setItem('buzzerState', initialState);
    return initialState;
}

// 전체 상태 조회
export async function getAllState() {
    return {
        participants: await getParticipants(),
        gameState: await getGameState(),
        buzzerState: await getBuzzerState()
    };
}
