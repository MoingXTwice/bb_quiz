import React, { createContext, useContext, useState, useEffect } from 'react';
import { useSocket } from './SocketContext';
import { participantAPI, gameAPI } from '../utils/api';

const AppContext = createContext();

export const useApp = () => {
    const context = useContext(AppContext);
    if (!context) {
        throw new Error('useApp must be used within an AppProvider');
    }
    return context;
};

export const AppProvider = ({ children }) => {
    const { socket, connected } = useSocket();
    const [participants, setParticipants] = useState([]);
    const [gameState, setGameState] = useState({
        currentGame: null,
        currentQuestionId: null,
        currentQuestion: null,
        usedQuestionIds: [],
        phase: 'ready',
        currentAnswerer: null,
        disabledParticipants: []
    });
    const [buzzerState, setBuzzerState] = useState({
        pressed: false,
        pressedBy: null,
        timestamp: null
    });
    const [loading, setLoading] = useState(true);

    // 초기 데이터 로드
    useEffect(() => {
        const loadInitialData = async () => {
            try {
                const response = await gameAPI.getState();
                setParticipants(response.data.participants || []);
                setGameState(response.data.gameState || gameState);
                setBuzzerState(response.data.buzzerState || buzzerState);
            } catch (error) {
                console.error('초기 데이터 로드 실패:', error);
            } finally {
                setLoading(false);
            }
        };

        if (connected) {
            loadInitialData();
        }
    }, [connected]);

    // Socket 이벤트 리스너
    useEffect(() => {
        if (!socket) return;

        // 초기 상태 수신
        socket.on('state:initial', (state) => {
            setParticipants(state.participants || []);
            setGameState(state.gameState || gameState);
            setBuzzerState(state.buzzerState || buzzerState);
        });

        // 참여자 업데이트
        socket.on('participants:updated', (updatedParticipants) => {
            setParticipants(updatedParticipants);
        });

        // 부저 이벤트
        socket.on('buzzer:pressed', ({ participantId, timestamp }) => {
            setBuzzerState({
                pressed: true,
                pressedBy: participantId,
                timestamp
            });
        });

        socket.on('buzzer:reset', () => {
            setBuzzerState({
                pressed: false,
                pressedBy: null,
                timestamp: null
            });
        });

        // 게임 이벤트
        socket.on('game:questionChanged', ({ question }) => {
            setGameState(prev => ({
                ...prev,
                currentQuestion: question,
                currentQuestionId: question.id,
                phase: 'waiting', // 문제 공개와 동시에 부저 시작
                currentAnswerer: null,
                disabledParticipants: []
            }));
        });

        socket.on('game:phaseChanged', ({ phase }) => {
            setGameState(prev => ({ ...prev, phase }));
        });

        socket.on('game:started', ({ gameName }) => {
            setGameState(prev => ({
                ...prev,
                currentGame: gameName
            }));
        });

        socket.on('game:reset', () => {
            setGameState({
                currentGame: null,
                currentQuestionId: null,
                currentQuestion: null,
                usedQuestionIds: [],
                phase: 'ready',
                currentAnswerer: null,
                disabledParticipants: []
            });
            setBuzzerState({
                pressed: false,
                pressedBy: null,
                timestamp: null
            });
        });

        socket.on('game:giveUp', () => {
            setGameState(prev => ({ ...prev, phase: 'result' }));
            // 문제 포기 시 부저 상태 리셋
            setBuzzerState({
                pressed: false,
                pressedBy: null,
                timestamp: null
            });
        });

        // 정답 이벤트
        socket.on('answer:correct', () => {
            setGameState(prev => ({ ...prev, phase: 'result' }));
            // 정답 시 부저 상태 리셋
            setBuzzerState({
                pressed: false,
                pressedBy: null,
                timestamp: null
            });
        });

        socket.on('answer:wrong', () => {
            setBuzzerState({
                pressed: false,
                pressedBy: null,
                timestamp: null
            });
        });

        return () => {
            socket.off('state:initial');
            socket.off('participants:updated');
            socket.off('buzzer:pressed');
            socket.off('buzzer:reset');
            socket.off('game:questionChanged');
            socket.off('game:phaseChanged');
            socket.off('game:started');
            socket.off('game:reset');
            socket.off('game:giveUp');
            socket.off('answer:correct');
            socket.off('answer:wrong');
        };
    }, [socket]);

    const value = {
        participants,
        setParticipants,
        gameState,
        setGameState,
        buzzerState,
        setBuzzerState,
        loading,
        socket,
        connected
    };

    return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};
