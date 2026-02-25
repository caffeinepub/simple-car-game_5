import React, { useRef, useState, useCallback, useEffect } from 'react';
import GameCanvas from '../components/GameCanvas';
import GameOverScreen from '../components/GameOverScreen';
import { useGameLoop, CANVAS_WIDTH, CANVAS_HEIGHT, type GameState } from '../hooks/useGameLoop';
import { useHighScore, useSubmitHighScore } from '../hooks/useQueries';

function getInitialDisplayState(): GameState {
    return {
        running: false,
        gameOver: false,
        started: false,
        playerX: CANVAS_WIDTH / 2 - 20,
        enemies: [],
        roadOffset: 0,
        score: 0,
        speed: 220,
        spawnTimer: 0,
        spawnInterval: 1.8,
        scoreTimer: 0,
        enemyIdCounter: 0,
    };
}

const Game: React.FC = () => {
    const [gameOver, setGameOver] = useState(false);
    const [finalScore, setFinalScore] = useState(0);
    const [localHighScore, setLocalHighScore] = useState(0);
    const [isNewHighScore, setIsNewHighScore] = useState(false);
    const [started, setStarted] = useState(false);
    const [displayState] = useState<GameState>(getInitialDisplayState);

    const { data: backendHighScore } = useHighScore();
    const { mutate: submitHighScore } = useSubmitHighScore();

    // Sync backend high score to local
    useEffect(() => {
        if (backendHighScore !== undefined) {
            const hs = Number(backendHighScore);
            setLocalHighScore(prev => Math.max(prev, hs));
        }
    }, [backendHighScore]);

    const handleGameOver = useCallback((score: number) => {
        setFinalScore(score);
        setGameOver(true);

        setLocalHighScore(prev => {
            const newHs = Math.max(prev, score);
            if (score > prev) {
                setIsNewHighScore(true);
                submitHighScore(score);
            } else {
                setIsNewHighScore(false);
            }
            return newHs;
        });
    }, [submitHighScore]);

    const { stateRef, start, restart, setRenderCallback } = useGameLoop(handleGameOver);

    const handleStart = useCallback(() => {
        setGameOver(false);
        setIsNewHighScore(false);
        setStarted(true);
        start();
    }, [start]);

    const handleRestart = useCallback(() => {
        setGameOver(false);
        setIsNewHighScore(false);
        restart();
    }, [restart]);

    // Live score display - read from stateRef each frame via a separate RAF
    const [displayScore, setDisplayScore] = useState(0);
    const scoreRafRef = useRef<number>(0);

    useEffect(() => {
        const updateScore = () => {
            if (stateRef.current.running) {
                setDisplayScore(stateRef.current.score);
            }
            scoreRafRef.current = requestAnimationFrame(updateScore);
        };
        scoreRafRef.current = requestAnimationFrame(updateScore);
        return () => cancelAnimationFrame(scoreRafRef.current);
    }, [stateRef]);

    const currentHighScore = Math.max(localHighScore, Number(backendHighScore ?? 0));

    return (
        <div className="min-h-screen flex flex-col items-center justify-between"
            style={{ background: 'oklch(0.1 0.01 260)' }}>
            {/* Header */}
            <header className="w-full flex items-center justify-center py-4 px-4"
                style={{ borderBottom: '1px solid oklch(0.25 0.04 260)' }}>
                <h1
                    className="font-arcade flicker"
                    style={{
                        fontSize: 'clamp(10px, 2.5vw, 16px)',
                        color: '#00e5ff',
                        textShadow: '0 0 10px #00e5ff, 0 0 30px #00e5ff66',
                        letterSpacing: '0.1em',
                    }}
                >
                    🏎 ROAD RUSH
                </h1>
            </header>

            {/* Main game area */}
            <main className="flex flex-col items-center gap-4 py-4 flex-1 justify-center">
                {/* Score bar */}
                <div className="flex gap-8 items-center">
                    <div className="flex flex-col items-center gap-1">
                        <span
                            className="font-arcade"
                            style={{ fontSize: '7px', color: '#aaaacc', letterSpacing: '0.08em' }}
                        >
                            SCORE
                        </span>
                        <span
                            className="font-arcade"
                            style={{
                                fontSize: '14px',
                                color: '#00e5ff',
                                textShadow: '0 0 10px #00e5ff',
                                minWidth: '60px',
                                textAlign: 'center',
                            }}
                        >
                            {gameOver ? finalScore : displayScore}
                        </span>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                        <span
                            className="font-arcade"
                            style={{ fontSize: '7px', color: '#aaaacc', letterSpacing: '0.08em' }}
                        >
                            BEST
                        </span>
                        <span
                            className="font-arcade"
                            style={{
                                fontSize: '14px',
                                color: '#ffd600',
                                textShadow: '0 0 10px #ffd600',
                                minWidth: '60px',
                                textAlign: 'center',
                            }}
                        >
                            {currentHighScore}
                        </span>
                    </div>
                </div>

                {/* Canvas wrapper */}
                <div className="game-canvas-wrapper relative">
                    <GameCanvas
                        setRenderCallback={setRenderCallback}
                        initialState={displayState}
                    />

                    {/* Game over overlay */}
                    {gameOver && (
                        <GameOverScreen
                            score={finalScore}
                            highScore={currentHighScore}
                            isNewHighScore={isNewHighScore}
                            onRestart={handleRestart}
                        />
                    )}
                </div>

                {/* Start button */}
                {!started && !gameOver && (
                    <button
                        onClick={handleStart}
                        className="neon-btn px-8 py-4 mt-2"
                        style={{ fontSize: '10px' }}
                    >
                        START GAME
                    </button>
                )}

                {/* Controls hint */}
                <div className="flex gap-6 items-center mt-1">
                    <div className="flex items-center gap-2">
                        <kbd
                            className="font-arcade px-2 py-1 rounded-sm"
                            style={{
                                fontSize: '7px',
                                background: 'oklch(0.18 0.03 260)',
                                border: '1px solid oklch(0.35 0.05 260)',
                                color: '#aaaacc',
                            }}
                        >
                            ←
                        </kbd>
                        <kbd
                            className="font-arcade px-2 py-1 rounded-sm"
                            style={{
                                fontSize: '7px',
                                background: 'oklch(0.18 0.03 260)',
                                border: '1px solid oklch(0.35 0.05 260)',
                                color: '#aaaacc',
                            }}
                        >
                            →
                        </kbd>
                        <span
                            className="font-arcade"
                            style={{ fontSize: '6px', color: '#666688' }}
                        >
                            or
                        </span>
                        <kbd
                            className="font-arcade px-2 py-1 rounded-sm"
                            style={{
                                fontSize: '7px',
                                background: 'oklch(0.18 0.03 260)',
                                border: '1px solid oklch(0.35 0.05 260)',
                                color: '#aaaacc',
                            }}
                        >
                            A
                        </kbd>
                        <kbd
                            className="font-arcade px-2 py-1 rounded-sm"
                            style={{
                                fontSize: '7px',
                                background: 'oklch(0.18 0.03 260)',
                                border: '1px solid oklch(0.35 0.05 260)',
                                color: '#aaaacc',
                            }}
                        >
                            D
                        </kbd>
                        <span
                            className="font-arcade"
                            style={{ fontSize: '6px', color: '#666688' }}
                        >
                            to move
                        </span>
                    </div>
                </div>
            </main>

            {/* Footer */}
            <footer className="w-full py-3 px-4 flex items-center justify-center"
                style={{ borderTop: '1px solid oklch(0.25 0.04 260)' }}>
                <p
                    className="font-orbitron text-center"
                    style={{ fontSize: '10px', color: 'oklch(0.45 0.04 260)' }}
                >
                    Built with{' '}
                    <span style={{ color: '#ff4081' }}>♥</span>
                    {' '}using{' '}
                    <a
                        href={`https://caffeine.ai/?utm_source=Caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname || 'road-rush')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: '#00e5ff', textDecoration: 'none' }}
                    >
                        caffeine.ai
                    </a>
                    {' '}© {new Date().getFullYear()}
                </p>
            </footer>
        </div>
    );
};

export default Game;
