import axios from 'axios';

// 현재 접속한 호스트의 IP/도메인 자동 감지
// PC: localhost, 모바일: 192.168.x.x 등
const API_BASE_URL = typeof window !== 'undefined'
    ? `http://${window.location.hostname}:3000/api`
    : 'http://localhost:3000/api';

const api = axios.create({
    baseURL: API_BASE_URL,
    timeout: 10000,
    headers: {
        'Content-Type': 'application/json'
    }
});

// 참여자 API
export const participantAPI = {
    getAll: () => api.get('/participants'),
    create: (data) => api.post('/participants', data),
    update: (id, data) => api.put(`/participants/${id}`, data),
    delete: (id) => api.delete(`/participants/${id}`),
    updateScore: (id, score) => api.put(`/participants/${id}/score`, { score })
};

// 게임 API
export const gameAPI = {
    getState: () => api.get('/games/state'),
    reset: () => api.post('/games/reset')
};

// 이미지 업로드 API
export const uploadAPI = {
    uploadImage: async (file) => {
        const formData = new FormData();
        formData.append('image', file);

        const response = await api.post('/upload', formData, {
            headers: {
                'Content-Type': 'multipart/form-data'
            }
        });

        return response.data;
    }
};

export default api;
