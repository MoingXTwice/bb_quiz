import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { testGameQuestions } from '../data/questions';
import './GamePage.css';

export default function TestGamePage() {
    const navigate = useNavigate();
    const { gameState, buzzerState, socket, participants } = useApp();
    const [showResult, setShowResult] = useState(false);
    const [isCorrect, setIsCorrect] = useState(false);
    const [answer, setAnswer] = useState('');

    useEffect(() => {
        // 게임 시작
        if (socket) {
            socket.emit('game:start', { gameName: 'test' });
        }
    }, [socket]);

    useEffect(() => {
        // 정답/오답 결과 처리
        const handleCorrect = () => {
            setIsCorrect(true);
            setShowResult(true);
            setTimeout(() => {
                setShowResult(false);
                setAnswer('');
            }, 2000);
        };

        const handleWrong = () => {
            setIsCorrect(false);
            setShowResult(true);
            setTimeout(() => {
                setShowResult(false);
                setAnswer('');
            }, 1000);
        };

        if (socket) {
            socket.on('answer:correct', handleCorrect);
            socket.on('answer:wrong', handleWrong);
        }

        return () => {
            if (socket) {
                socket.off('answer:correct', handleCorrect);
                socket.off('answer:wrong', handleWrong);
            }
        };
    }, [socket]);

    const handleNextQuestion = () => {
        if (!socket) return;
        // 다음 문제 요청 시 자동으로 부저 시작 (waiting 상태로)
        socket.emit('game:nextQuestion', { questions: testGameQuestions });
    };

    const handleSubmitAnswer = (e) => {
        e.preventDefault();
        if (!socket || !answer.trim() || !buzzerState.pressedBy) return;

        socket.emit('game:submitAnswer', {
            participantId: buzzerState.pressedBy, // 부저 누른 사람
            answer: answer.trim()
        });
    };

    const handleGiveUp = () => {
        if (!confirm('이 문제를 포기하시겠습니까?')) return;
        if (!socket) return;

        socket.emit('game:giveUp');
    };

    const currentAnswerer = participants.find(p => p.id === gameState.currentAnswerer);
    const buzzerPressedBy = participants.find(p => p.id === buzzerState.pressedBy);

    return (
        <div className="game-page">
            <div className="container">
                {/* 헤더 */}
                <div className="game-header">
                    <button className="btn-back" onClick={() => navigate('/')}>
                        ← 메인으로
                    </button>
                    <h1>테스트 게임</h1>
                    <div className="game-info">
                        {gameState.usedQuestionIds.length} / {testGameQuestions.length} 문제
                    </div>
                </div>

                {/* 전광판 */}
                {buzzerPressedBy && (
                    <div className="scoreboard card">
                        <div className="current-answerer">
                            🔔 {buzzerPressedBy.nickname}
                        </div>
                    </div>
                )}

                {/* 게임 화면 */}
                <div className="game-content card">
                    {showResult ? (
                        /* 정답/오답 표시 */
                        <div className="result-display">
                            <img
                                src={isCorrect ? '/images/correct.png' : '/images/wrong.png'}
                                alt={isCorrect ? '정답' : '오답'}
                                className="result-image"
                            />
                        </div>
                    ) : gameState.phase === 'ready' ? (
                        /* 준비 단계 - 공개 버튼 */
                        <div className="phase-ready">
                            <h2>다음 문제 시작</h2>
                            <button className="btn-large btn-primary" onClick={handleNextQuestion}>
                                공개
                            </button>
                        </div>
                    ) : gameState.phase === 'waiting' || gameState.phase === 'answering' ? (
                        /* 부저 대기 & 정답 입력 */
                        <div className="phase-waiting">
                            <div className="question-text">
                                {gameState.currentQuestion?.question}
                            </div>

                            {buzzerState.pressed ? (
                                <div className="answerer-info">
                                    🔔 {buzzerPressedBy?.nickname}님이 부저를 눌렀습니다!
                                </div>
                            ) : (
                                <div className="waiting-message">
                                    <div className="buzzer-animation">🔔</div>
                                    <p>부저를 기다리는 중...</p>
                                </div>
                            )}

                            {/* PC에서 정답 입력 */}
                            <form onSubmit={handleSubmitAnswer} className="answer-form">
                                <input
                                    type="text"
                                    className="answer-input"
                                    placeholder="정답을 입력하세요 (PC)"
                                    value={answer}
                                    onChange={(e) => setAnswer(e.target.value)}
                                    autoFocus={buzzerState.pressed}
                                />
                                <div className="button-group">
                                    <button
                                        type="submit"
                                        className="btn-large btn-success"
                                        disabled={!answer.trim() || !buzzerState.pressed}
                                    >
                                        정답 제출
                                    </button>
                                    <button type="button" className="btn-large btn-danger" onClick={handleGiveUp}>
                                        문제 포기
                                    </button>
                                </div>
                            </form>
                        </div>

                    ) : gameState.phase === 'result' ? (
                        /* 결과 (정답 후) */
                        <div className="phase-result">
                            <div className="result-info">
                                <h2>정답: {gameState.currentQuestion?.answer}</h2>
                            </div>
                            <button className="btn-large btn-primary" onClick={handleNextQuestion}>
                                다음 문제
                            </button>
                        </div>
                    ) : null}
                </div>

                {/* 점수판 */}
                <div className="participants-scores card">
                    <h3>현재 점수</h3>
                    <div className="score-list">
                        {[...participants].sort((a, b) => b.score - a.score).map((p, index) => (
                            <div key={p.id} className="score-item">
                                <span className="rank">{index + 1}위</span>
                                <span className="name">{p.nickname}</span>
                                <span className="score">{p.score}점</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
