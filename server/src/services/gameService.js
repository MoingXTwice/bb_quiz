// 정답 확인
export function checkAnswer(userAnswer, correctAnswer) {
    const normalize = (str) => str.trim().toLowerCase().replace(/\s+/g, '');
    return normalize(userAnswer) === normalize(correctAnswer);
}

// 다음 문제 선택
export function getNextQuestion(questions, usedQuestionIds) {
    // 모든 문제를 사용했으면 리셋
    let availableQuestions = questions.filter(q => !usedQuestionIds.includes(q.id));

    if (availableQuestions.length === 0) {
        // 모든 문제 사용 완료, 전체 문제에서 다시 선택
        availableQuestions = questions;
    }

    // 랜덤 선택
    const randomIndex = Math.floor(Math.random() * availableQuestions.length);
    return availableQuestions[randomIndex];
}

// 점수 계산
export function calculateScore(currentScore, isCorrect) {
    return currentScore + (isCorrect ? 10 : -3);
}

// 부저 리셋 필요 여부 확인
export function shouldResetBuzzer(disabledParticipants, totalParticipants) {
    return disabledParticipants.length >= totalParticipants;
}
