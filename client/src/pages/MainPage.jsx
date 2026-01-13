import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { participantAPI, uploadAPI } from '../utils/api';
import './MainPage.css';

export default function MainPage() {
    const { participants, setParticipants, connected, socket } = useApp();
    const navigate = useNavigate();
    const [showAddModal, setShowAddModal] = useState(false);
    const [newParticipant, setNewParticipant] = useState({
        nickname: '',
        photo: null
    });
    const [uploading, setUploading] = useState(false);

    useEffect(() => {
        loadParticipants();
    }, []);

    const loadParticipants = async () => {
        try {
            const response = await participantAPI.getAll();
            setParticipants(response.data);
        } catch (error) {
            console.error('참여자 로드 실패:', error);
        }
    };

    const handleAddParticipant = async (e) => {
        e.preventDefault();

        try {
            setUploading(true);

            let photoUrl = null;
            if (newParticipant.photo) {
                const uploadResult = await uploadAPI.uploadImage(newParticipant.photo);
                photoUrl = uploadResult.url;
            }

            await participantAPI.create({
                nickname: newParticipant.nickname,
                photoUrl
            });

            setNewParticipant({ nickname: '', photo: null });
            setShowAddModal(false);
            await loadParticipants();
        } catch (error) {
            console.error('참여자 추가 실패:', error);
            alert('참여자 추가에 실패했습니다.');
        } finally {
            setUploading(false);
        }
    };

    const handleDeleteParticipant = async (id) => {
        if (!confirm('이 참여자를 삭제하시겠습니까?')) return;

        try {
            await participantAPI.delete(id);
            await loadParticipants();
        } catch (error) {
            console.error('참여자 삭제 실패:', error);
            alert('참여자 삭제에 실패했습니다.');
        }
    };

    const handleUpdateScore = async (id, currentScore) => {
        const newScore = prompt('새로운 점수를 입력하세요:', currentScore);
        if (newScore === null) return;

        const score = parseInt(newScore);
        if (isNaN(score)) {
            alert('올바른 숫자를 입력하세요.');
            return;
        }

        try {
            await participantAPI.updateScore(id, score);
            await loadParticipants();
        } catch (error) {
            console.error('점수 수정 실패:', error);
            alert('점수 수정에 실패했습니다.');
        }
    };

    const handleStartGame = (gameName) => {
        if (!socket) {
            alert('서버에 연결되지 않았습니다.');
            return;
        }

        if (participants.length === 0) {
            alert('최소 1명의 참여자가 필요합니다.');
            return;
        }

        socket.emit('game:start', { gameName });
        navigate(`/game/${gameName}`);
    };

    const sortedParticipants = [...participants].sort((a, b) => b.score - a.score);

    return (
        <div className="main-page">
            <div className="container">
                <header className="page-header">
                    <h1>⚾ 야구 퀴즈</h1>
                    <div className="connection-status">
                        {connected ? (
                            <span className="status-connected">🟢 연결됨</span>
                        ) : (
                            <span className="status-disconnected">🔴 연결 끊김</span>
                        )}
                    </div>
                </header>

                {/* 게임 선택 */}
                <section className="game-selection card">
                    <h2>게임 선택</h2>
                    <div className="game-cards">
                        <div className="game-card" onClick={() => handleStartGame('test')}>
                            <div className="game-icon">📝</div>
                            <h3>테스트 게임</h3>
                            <p>일반 상식 10문제</p>
                        </div>
                        <div className="game-card" onClick={() => handleStartGame('cheer-song')}>
                            <div className="game-icon">🎵</div>
                            <h3>응원가 맞추기</h3>
                            <p>N초 듣고 맞추기</p>
                        </div>
                    </div>
                </section>

                {/* 참여자 관리 */}
                <section className="participants-section card">
                    <div className="section-header">
                        <h2>참여자 관리</h2>
                        <button className="btn-primary" onClick={() => setShowAddModal(true)}>
                            ➕ 참여자 추가
                        </button>
                    </div>

                    <div className="participants-grid">
                        {sortedParticipants.map((participant, index) => (
                            <div key={participant.id} className="participant-card">
                                <div className="participant-rank">{index + 1}위</div>
                                {participant.photoUrl && (
                                    <img
                                        src={participant.photoUrl}
                                        alt={participant.nickname}
                                        className="participant-photo"
                                    />
                                )}
                                <h3>{participant.nickname}</h3>
                                <div className="participant-score">
                                    {participant.score}점
                                </div>
                                <div className="participant-actions">
                                    <button
                                        className="btn-sm btn-secondary"
                                        onClick={() => handleUpdateScore(participant.id, participant.score)}
                                    >
                                        점수 수정
                                    </button>
                                    <button
                                        className="btn-sm btn-danger"
                                        onClick={() => handleDeleteParticipant(participant.id)}
                                    >
                                        삭제
                                    </button>
                                </div>
                            </div>
                        ))}

                        {participants.length === 0 && (
                            <div className="empty-state">
                                <p>참여자가 없습니다. 참여자를 추가해주세요.</p>
                            </div>
                        )}
                    </div>
                </section>

                {/* 부저 시스템 */}
                <section className="buzzer-section card">
                    <h2>부저 시스템</h2>
                    <button
                        className="btn-buzzer"
                        onClick={() => navigate('/buzzer')}
                    >
                        🔔 부저 시스템으로 이동
                    </button>
                </section>

                {/* 참여자 추가 모달 */}
                {showAddModal && (
                    <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
                        <div className="modal" onClick={(e) => e.stopPropagation()}>
                            <h2>참여자 추가</h2>
                            <form onSubmit={handleAddParticipant}>
                                <div className="form-group">
                                    <label>닉네임</label>
                                    <input
                                        type="text"
                                        value={newParticipant.nickname}
                                        onChange={(e) => setNewParticipant({ ...newParticipant, nickname: e.target.value })}
                                        required
                                        placeholder="닉네임을 입력하세요"
                                    />
                                </div>

                                <div className="form-group">
                                    <label>사진 (선택)</label>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) => setNewParticipant({ ...newParticipant, photo: e.target.files[0] })}
                                    />
                                </div>

                                <div className="modal-actions">
                                    <button type="button" className="btn-secondary" onClick={() => setShowAddModal(false)}>
                                        취소
                                    </button>
                                    <button type="submit" className="btn-primary" disabled={uploading}>
                                        {uploading ? '업로드 중...' : '추가'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
