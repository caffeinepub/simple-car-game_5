import React from 'react';

interface GameOverScreenProps {
    score: number;
    highScore: number;
    isNewHighScore: boolean;
    onRestart: () => void;
}

const GameOverScreen: React.FC<GameOverScreenProps> = ({
    score,
    highScore,
    isNewHighScore,
    onRestart,
}) => {
    return (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 z-10">
            <div className="flex flex-col items-center gap-5 px-6 py-8 rounded-none border-2 border-neon-magenta"
                style={{
                    boxShadow: '0 0 24px oklch(0.75 0.28 330 / 0.5), inset 0 0 24px oklch(0.75 0.28 330 / 0.05)',
                    background: 'rgba(10, 10, 26, 0.95)',
                    minWidth: '220px',
                }}>
                <h2
                    className="font-arcade text-center leading-relaxed"
                    style={{
                        fontSize: '14px',
                        color: '#ff4081',
                        textShadow: '0 0 10px #ff4081, 0 0 24px #ff408166',
                    }}
                >
                    GAME<br />OVER
                </h2>

                {isNewHighScore && (
                    <div
                        className="font-arcade text-center pulse-neon"
                        style={{
                            fontSize: '7px',
                            color: '#ffd600',
                            textShadow: '0 0 8px #ffd600, 0 0 20px #ffd60066',
                            letterSpacing: '0.05em',
                        }}
                    >
                        ★ NEW HIGH SCORE! ★
                    </div>
                )}

                <div className="flex flex-col items-center gap-2 w-full">
                    <div className="flex justify-between w-full gap-4">
                        <span
                            className="font-arcade"
                            style={{ fontSize: '7px', color: '#aaaacc' }}
                        >
                            SCORE
                        </span>
                        <span
                            className="font-arcade"
                            style={{
                                fontSize: '7px',
                                color: '#00e5ff',
                                textShadow: '0 0 8px #00e5ff',
                            }}
                        >
                            {score}
                        </span>
                    </div>
                    <div className="flex justify-between w-full gap-4">
                        <span
                            className="font-arcade"
                            style={{ fontSize: '7px', color: '#aaaacc' }}
                        >
                            BEST
                        </span>
                        <span
                            className="font-arcade"
                            style={{
                                fontSize: '7px',
                                color: '#ffd600',
                                textShadow: '0 0 8px #ffd600',
                            }}
                        >
                            {highScore}
                        </span>
                    </div>
                </div>

                <button
                    onClick={onRestart}
                    className="neon-btn mt-2 px-6 py-3"
                    style={{ fontSize: '8px' }}
                >
                    PLAY AGAIN
                </button>
            </div>
        </div>
    );
};

export default GameOverScreen;
