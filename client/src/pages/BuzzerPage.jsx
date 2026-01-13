import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import './BuzzerPage.css';

const STORAGE_KEY = 'bb_quiz_selected_participant';

export default function BuzzerPage() {
    const { participants, buzzerState, socket, connected } = useApp();
    const [selectedParticipant, setSelectedParticipant] = useState(null);
    const [showSettings, setShowSettings] = useState(false);

    // localStorage에서 참여자 정보 불러오기
    useEffect(() => {
        const savedParticipantId = localStorage.getItem(STORAGE_KEY);
        if (savedParticipantId && participants.length > 0) {
            const participant = participants.find(p => p.id === savedParticipantId);
            if (participant) {
                setSelectedParticipant(participant);
            }
        }
    }, [participants]);

    const handleSelectParticipant = (participant) => {
        setSelectedParticipant(participant);
        localStorage.setItem(STORAGE_KEY, participant.id);
    };

    const handleLogout = () => {
        setSelectedParticipant(null);
        localStorage.removeItem(STORAGE_KEY);
        setShowSettings(false);
    };

    const handleBuzzerPress = () => {
        if (!socket || !selectedParticipant || !connected) return;

        socket.emit('buzzer:press', { participantId: selectedParticipant.id });
    };

    // 부저 누를 수 있는지 확인
    const canPress = selectedParticipant && !buzzerState.pressed && connected;
    const iPressed = buzzerState.pressedBy === selectedParticipant?.id;

    return (
        <div className={`buzzer-page ${canPress ? 'can-press' : 'cannot-press'}`}>
            <div className="container">
                {!selectedParticipant ? (
                    /* 참여자 선택 화면 */
                    <div className="participant-selection">
                        <h1>참여자를 선택하세요</h1>
                        <div className="participant-select-grid">
                            {participants.map((participant) => (
                                <div
                                    key={participant.id}
                                    className="participant-select-card"
                                    onClick={() => handleSelectParticipant(participant)}
                                >
                                    {participant.photoUrl && (
                                        <img
                                            src={participant.photoUrl}
                                            alt={participant.nickname}
                                            className="participant-select-photo"
                                        />
                                    )}
                                    <h2>{participant.nickname}</h2>
                                    <p>{participant.score}점</p>
                                </div>
                            ))}
                        </div>
                    </div>
                ) : (
                    /* 부저 화면 */
                    <div className="buzzer-screen">
                        {/* 설정 버튼 */}
                        <button
                            className="btn-settings"
                            onClick={() => setShowSettings(!showSettings)}
                        >
                            ⚙️
                        </button>

                        {/* 설정 메뉴 */}
                        {showSettings && (
                            <div className="settings-menu">
                                <button className="btn-logout" onClick={handleLogout}>
                                    나가기
                                </button>
                            </div>
                        )}

                        <div className="buzzer-header">
                            <h2>{selectedParticipant.nickname}</h2>
                        </div>

                        {connected ? (
                            <>
                                {buzzerState.pressed ? (
                                    <div className="buzzer-status">
                                        {iPressed ? (
                                            <>
                                                <div className="success-icon">✅</div>
                                                <h1>부저를 눌렀습니다!</h1>
                                                <p>정답을 기다려주세요</p>
                                            </>
                                        ) : (
                                            <>
                                                <div className="info-icon">⏳</div>
                                                <h1>다른 사람이 먼저 눌렀습니다</h1>
                                                <p>다음 기회를 기다려주세요</p>
                                            </>
                                        )}
                                    </div>
                                ) : (
                                    <button
                                        className={`buzzer-button ${canPress ? 'active' : 'disabled'}`}
                                        onClick={handleBuzzerPress}
                                        disabled={!canPress}
                                    >
                                        <span className="buzzer-icon">🔔</span>
                                        <span className="buzzer-text">부저</span>
                                    </button>
                                )}
                            </>
                        ) : (
                            <div className="connection-error">
                                <h2>서버에 연결되지 않았습니다</h2>
                                <p>연결을 확인해주세요</p>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
