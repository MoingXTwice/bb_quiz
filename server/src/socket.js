import {
    getGameState,
    updateGameState,
    getBuzzerState,
    updateBuzzerState,
    resetBuzzerState,
    getParticipants,
    updateParticipantScore,
    getAllState
} from './services/storageService.js';
import { checkAnswer, getNextQuestion } from './services/gameService.js';

export function setupSocket(io) {
    io.on('connection', (socket) => {
        console.log(`✅ 클라이언트 연결: ${socket.id}`);

        // 연결 시 현재 상태 전송
        getAllState().then(state => {
            socket.emit('state:initial', state);
        });

        // 부저 누름
        socket.on('buzzer:press', async ({ participantId }) => {
            try {
                const buzzerState = await getBuzzerState();
                const gameState = await getGameState();

                // Phase 검증 - waiting 상태에서만 부저 허용
                if (gameState.phase !== 'waiting') {
                    socket.emit('buzzer:error', { message: '문제가 공개된 상태에서만 부저를 누를 수 있습니다.' });
                    return;
                }

                // 검증
                if (buzzerState.pressed) {
                    socket.emit('buzzer:error', { message: '이미 누른 사람이 있습니다.' });
                    return;
                }

                if (gameState.disabledParticipants.includes(participantId)) {
                    socket.emit('buzzer:error', { message: '이미 오답을 제출하여 비활성화되었습니다.' });
                    return;
                }

                // 부저 상태 업데이트
                const newBuzzerState = await updateBuzzerState({
                    pressed: true,
                    pressedBy: participantId,
                    timestamp: Date.now()
                });

                // 게임 상태 업데이트
                await updateGameState({
                    currentAnswerer: participantId,
                    phase: 'answering'
                });

                // 모든 클라이언트에게 브로드캐스트
                io.emit('buzzer:pressed', { participantId, timestamp: newBuzzerState.timestamp });

                console.log(`🔔 부저: ${participantId}`);
            } catch (error) {
                console.error('부저 처리 오류:', error);
                socket.emit('buzzer:error', { message: '부저 처리 중 오류가 발생했습니다.' });
            }
        });

        // 정답 제출
        socket.on('game:submitAnswer', async ({ participantId, answer }) => {
            try {
                const gameState = await getGameState();
                const participants = await getParticipants();

                if (gameState.currentAnswerer !== participantId) {
                    socket.emit('answer:error', { message: '답변 권한이 없습니다.' });
                    return;
                }

                // 정답 확인
                const isCorrect = checkAnswer(answer, gameState.currentQuestion.answer);

                // 점수 업데이트
                const participant = participants.find(p => p.id === participantId);
                const newScore = participant.score + (isCorrect ? 10 : -3);
                await updateParticipantScore(participantId, newScore);

                if (isCorrect) {
                    // 정답인 경우
                    await updateGameState({ phase: 'result' });
                    await resetBuzzerState();

                    io.emit('answer:correct', {
                        participantId,
                        answer,
                        newScore,
                        correctAnswer: gameState.currentQuestion.answer
                    });

                    console.log(`✅ 정답: ${participantId} - ${answer}`);
                } else {
                    // 오답인 경우
                    const disabledParticipants = [...gameState.disabledParticipants, participantId];

                    //모든 참여자가 틀린 경우 리셋
                    if (disabledParticipants.length >= participants.length) {
                        await updateGameState({
                            disabledParticipants: [],
                            phase: 'waiting'
                        });
                        await resetBuzzerState();

                        io.emit('buzzer:reset', { reason: 'all_failed' });
                    } else {
                        await updateGameState({
                            disabledParticipants,
                            phase: 'waiting',
                            currentAnswerer: null
                        });
                        await resetBuzzerState();
                    }

                    io.emit('answer:wrong', {
                        participantId,
                        answer,
                        newScore
                    });

                    console.log(`❌ 오답: ${participantId} - ${answer}`);
                }

                // 업데이트된 참여자 목록 전송
                const updatedParticipants = await getParticipants();
                io.emit('participants:updated', updatedParticipants);

            } catch (error) {
                console.error('정답 제출 오류:', error);
                socket.emit('answer:error', { message: '정답 제출 중 오류가 발생했습니다.' });
            }
        });

        // 다음 문제
        socket.on('game:nextQuestion', async ({ questions }) => {
            try {
                const gameState = await getGameState();
                const nextQuestion = getNextQuestion(questions, gameState.usedQuestionIds);

                if (!nextQuestion) {
                    socket.emit('game:error', { message: '더 이상 문제가 없습니다.' });
                    return;
                }

                // 문제 공개와 동시에 부저 시작 (waiting 상태)
                await updateGameState({
                    currentQuestion: nextQuestion,
                    currentQuestionId: nextQuestion.id,
                    usedQuestionIds: [...gameState.usedQuestionIds, nextQuestion.id],
                    phase: 'waiting', // question 대신 waiting으로 바로 시작
                    currentAnswerer: null,
                    disabledParticipants: []
                });

                await resetBuzzerState();

                io.emit('game:questionChanged', { question: nextQuestion });

                console.log(`📝 새 문제: ${nextQuestion.question}`);
            } catch (error) {
                console.error('다음 문제 오류:', error);
                socket.emit('game:error', { message: '다음 문제 로드 중 오류가 발생했습니다.' });
            }
        });

        // 문제 공개 (부저 대기 시작)
        socket.on('game:revealQuestion', async () => {
            try {
                await updateGameState({ phase: 'waiting' });
                io.emit('game:phaseChanged', { phase: 'waiting' });

                console.log('⏰ 부저 대기 시작');
            } catch (error) {
                console.error('문제 공개 오류:', error);
            }
        });

        // 문제 포기
        socket.on('game:giveUp', async () => {
            try {
                const gameState = await getGameState();

                await updateGameState({
                    phase: 'result',
                    currentAnswerer: null
                });
                await resetBuzzerState();

                io.emit('game:giveUp', {
                    correctAnswer: gameState.currentQuestion?.answer
                });

                console.log('⏭️  문제 포기');
            } catch (error) {
                console.error('문제 포기 오류:', error);
            }
        });

        // 게임 시작
        socket.on('game:start', async ({ gameName }) => {
            try {
                await updateGameState({
                    currentGame: gameName,
                    usedQuestionIds: [],
                    phase: 'ready'
                });

                io.emit('game:started', { gameName });

                console.log(`🎮 게임 시작: ${gameName}`);
            } catch (error) {
                console.error('게임 시작 오류:', error);
            }
        });

        // 게임 리셋
        socket.on('game:reset', async () => {
            try {
                await updateGameState({
                    currentGame: null,
                    currentQuestionId: null,
                    usedQuestionIds: [],
                    phase: 'ready',
                    currentAnswerer: null,
                    disabledParticipants: [],
                    currentQuestion: null
                });
                await resetBuzzerState();

                io.emit('game:reset');

                console.log('🔄 게임 리셋');
            } catch (error) {
                console.error('게임 리셋 오류:', error);
            }
        });

        // 연결 해제
        socket.on('disconnect', () => {
            console.log(`❌ 클라이언트 연결 해제: ${socket.id}`);
        });
    });
}
