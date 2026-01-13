import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { SocketProvider } from './context/SocketContext';
import { AppProvider } from './context/AppContext';
import MainPage from './pages/MainPage';
import BuzzerPage from './pages/BuzzerPage';
import TestGamePage from './pages/TestGamePage';
import CheerSongGamePage from './pages/CheerSongGamePage';
import './styles/global.css';
import './styles/variables.css';
import './styles/responsive.css';

function App() {
  return (
    <SocketProvider>
      <AppProvider>
        <Router>
          <Routes>
            <Route path="/" element={<MainPage />} />
            <Route path="/buzzer" element={<BuzzerPage />} />
            <Route path="/game/test" element={<TestGamePage />} />
            <Route path="/game/cheer-song" element={<CheerSongGamePage />} />
          </Routes>
        </Router>
      </AppProvider>
    </SocketProvider>
  );
}

export default App;
