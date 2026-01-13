import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { cheerSongQuestions } from '../data/questions';
import './GamePage.css';

export default function CheerSongGamePage() {
    const navigate = useNavigate();
    const { gameState, buzzerState, socket, participants } = useApp();
    const [showResult, setShowResult] = useState(false);
    const [isCorrect, setIsCorrect] = useState(false);
    const [answer, setAnswer] = useState('');
    const videoRef = useRef(null);

    useEffect(() => {
        // 게임 시작
        if (socket) {
            socket.emit('game:start', { gameName: 'cheerSong' });
        }
    }, [socket]);

    useEffect(() => {
        // 정답/오답 결과 처리
        const handleCorrect = () => {
            setIsCorrect(true);
            setShowResult(true);
            // 정답 시 전체 영상 재생
            if (videoRef.current) {
                videoRef.current.currentTime = 0;
                videoRef.current.play();
            }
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

    // 부저가 눌리면 비디오 정지
    useEffect(() => {
        if (buzzerState.pressed && videoRef.current) {
            videoRef.current.pause();
        }
    }, [buzzerState.pressed]);

    const handleNextQuestion = () => {
        if (!socket) return;
        socket.emit('game:nextQuestion', { questions: cheerSongQuestions });
    };

    const handlePlaySeconds = (seconds) => {
        if (!videoRef.current || buzzerState.pressed) return;

        videoRef.current.currentTime = 0;
        videoRef.current.play();

        // 지정된 초 후 정지
        setTimeout(() => {
            if (videoRef.current) {
                videoRef.current.pause();
            }
        }, seconds * 1000);
    };

    const handleSubmitAnswer = (e) => {
        e.preventDefault();
        if (!socket || !answer.trim() || !buzzerState.pressedBy) return;

        socket.emit('game:submitAnswer', {
            participantId: buzzerState.pressedBy,
            answer: answer.trim()
        });
    };

    const handleGiveUp = () => {
        if (!confirm('이 문제를 포기하시겠습니까?')) return;
        if (!socket) return;

        socket.emit('game:giveUp');
    };

    const buzzerPressedBy = participants.find(p => p.id === buzzerState.pressedBy);

    return (
        <div className="game-page">
            <div className="container">
                {/* 헤더 */}
                <div className="game-header">
                    <button className="btn-back" onClick={() => navigate('/')}>
                        ← 메인으로
                    </button>
                    <h1>응원가 맞추기</h1>
                    <div className="game-info">
                        {gameState.usedQuestionIds.length} / {cheerSongQuestions.length} 문제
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
                        /* 준비 단계 */
                        <div className="phase-ready">
                            <h2>다음 문제 시작</h2>
                            <button className="btn-large btn-primary" onClick={handleNextQuestion}>
                                공개
                            </button>
                        </div>
                    ) : gameState.phase === 'waiting' || gameState.phase === 'answering' ? (
                        /* 비디오 재생 및 정답 입력 */
                        <div className="phase-waiting cheer-song-game">
                            {/* 비디오 플레이어 (숨김 - 소리만) */}
                            <div className="video-container audio-only">
                                <video
                                    ref={videoRef}
                                    className="cheer-video"
                                    src={gameState.currentQuestion?.videoUrl}
                                    onEnded={() => {
                                        // 영상 종료 시 처리
                                    }}
                                />
                                <div className="audio-only-overlay">
                                    🎵 소리만 재생 중...
                                </div>
                            </div>

                            {/* 재생 시간 버튼 */}
                            {!buzzerState.pressed && (
                                <div className="time-buttons">
                                    <button
                                        className="btn-time"
                                        onClick={() => handlePlaySeconds(1)}
                                    >
                                        1초
                                    </button>
                                    <button
                                        className="btn-time"
                                        onClick={() => handlePlaySeconds(2)}
                                    >
                                        2초
                                    </button>
                                    <button
                                        className="btn-time"
                                        onClick={() => handlePlaySeconds(3)}
                                    >
                                        3초
                                    </button>
                                    <button
                                        className="btn-time"
                                        onClick={() => handlePlaySeconds(5)}
                                    >
                                        5초
                                    </button>
                                </div>
                            )}

                            {buzzerState.pressed && (
                                <div className="answerer-info">
                                    🔔 {buzzerPressedBy?.nickname}님이 부저를 눌렀습니다!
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

                                {/* 정답 후 전체 영상 재생 */}
                                <div className="video-container">
                                    <video
                                        ref={videoRef}
                                        className="cheer-video"
                                        src={gameState.currentQuestion?.videoUrl}
                                        controls
                                    />
                                </div>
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
