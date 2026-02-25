import React, { useRef, useEffect, useCallback } from 'react';
import {
    CANVAS_WIDTH,
    CANVAS_HEIGHT,
    ROAD_LEFT,
    ROAD_RIGHT,
    ROAD_WIDTH,
    PLAYER_WIDTH,
    PLAYER_HEIGHT,
    ENEMY_WIDTH,
    ENEMY_HEIGHT,
    PLAYER_Y,
    type GameState,
} from '../hooks/useGameLoop';

interface GameCanvasProps {
    setRenderCallback: (cb: (state: GameState) => void) => void;
    initialState: GameState;
}

// Preload images
function loadImage(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
    });
}

const GameCanvas: React.FC<GameCanvasProps> = ({ setRenderCallback, initialState }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const imagesRef = useRef<{
        road: HTMLImageElement | null;
        player: HTMLImageElement | null;
        enemy1: HTMLImageElement | null;
        enemy2: HTMLImageElement | null;
    }>({ road: null, player: null, enemy1: null, enemy2: null });

    const drawGame = useCallback((state: GameState) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const imgs = imagesRef.current;

        // Clear
        ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

        // Background (outside road)
        ctx.fillStyle = '#0d0d1a';
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

        // Draw road background
        ctx.fillStyle = '#1a1a2e';
        ctx.fillRect(ROAD_LEFT, 0, ROAD_WIDTH, CANVAS_HEIGHT);

        // Draw road tile (scrolling)
        if (imgs.road) {
            const tileH = 512;
            const tileW = 256;
            const scaleX = ROAD_WIDTH / tileW;
            const scaledH = tileH * scaleX;
            const offset = state.roadOffset % scaledH;

            // Draw two tiles to cover the canvas
            for (let y = -scaledH + offset; y < CANVAS_HEIGHT + scaledH; y += scaledH) {
                ctx.drawImage(imgs.road, ROAD_LEFT, y, ROAD_WIDTH, scaledH);
            }
        } else {
            // Fallback road drawing
            ctx.fillStyle = '#2a2a3e';
            ctx.fillRect(ROAD_LEFT, 0, ROAD_WIDTH, CANVAS_HEIGHT);

            // Lane markings
            ctx.strokeStyle = '#ffffff44';
            ctx.lineWidth = 3;
            ctx.setLineDash([30, 20]);
            const laneW = ROAD_WIDTH / 3;
            for (let i = 1; i < 3; i++) {
                const x = ROAD_LEFT + laneW * i;
                const dashOffset = -(state.roadOffset % 50);
                ctx.lineDashOffset = dashOffset;
                ctx.beginPath();
                ctx.moveTo(x, 0);
                ctx.lineTo(x, CANVAS_HEIGHT);
                ctx.stroke();
            }
            ctx.setLineDash([]);
        }

        // Road edge lines (neon glow)
        ctx.strokeStyle = '#00e5ff';
        ctx.lineWidth = 2;
        ctx.shadowColor = '#00e5ff';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.moveTo(ROAD_LEFT, 0);
        ctx.lineTo(ROAD_LEFT, CANVAS_HEIGHT);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(ROAD_RIGHT, 0);
        ctx.lineTo(ROAD_RIGHT, CANVAS_HEIGHT);
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Draw enemies
        for (const enemy of state.enemies) {
            const img = enemy.type === 0 ? imgs.enemy1 : imgs.enemy2;
            if (img) {
                ctx.drawImage(img, enemy.x, enemy.y, ENEMY_WIDTH, ENEMY_HEIGHT);
            } else {
                // Fallback enemy drawing
                ctx.fillStyle = enemy.type === 0 ? '#ffd600' : '#2979ff';
                ctx.shadowColor = enemy.type === 0 ? '#ffd600' : '#2979ff';
                ctx.shadowBlur = 10;
                ctx.beginPath();
                ctx.roundRect(enemy.x, enemy.y, ENEMY_WIDTH, ENEMY_HEIGHT, 6);
                ctx.fill();
                ctx.shadowBlur = 0;

                // Windshield
                ctx.fillStyle = enemy.type === 0 ? '#fff9c4' : '#bbdefb';
                ctx.beginPath();
                ctx.roundRect(enemy.x + 6, enemy.y + 8, ENEMY_WIDTH - 12, 18, 3);
                ctx.fill();

                // Wheels
                ctx.fillStyle = '#111';
                ctx.fillRect(enemy.x - 4, enemy.y + 10, 6, 14);
                ctx.fillRect(enemy.x + ENEMY_WIDTH - 2, enemy.y + 10, 6, 14);
                ctx.fillRect(enemy.x - 4, enemy.y + ENEMY_HEIGHT - 24, 6, 14);
                ctx.fillRect(enemy.x + ENEMY_WIDTH - 2, enemy.y + ENEMY_HEIGHT - 24, 6, 14);
            }
        }

        // Draw player car
        if (imgs.player) {
            ctx.drawImage(imgs.player, state.playerX, PLAYER_Y, PLAYER_WIDTH, PLAYER_HEIGHT);
        } else {
            // Fallback player drawing
            ctx.fillStyle = '#ff1744';
            ctx.shadowColor = '#ff1744';
            ctx.shadowBlur = 14;
            ctx.beginPath();
            ctx.roundRect(state.playerX, PLAYER_Y, PLAYER_WIDTH, PLAYER_HEIGHT, 6);
            ctx.fill();
            ctx.shadowBlur = 0;

            // Windshield
            ctx.fillStyle = '#ffcdd2';
            ctx.beginPath();
            ctx.roundRect(state.playerX + 6, PLAYER_Y + PLAYER_HEIGHT - 30, PLAYER_WIDTH - 12, 18, 3);
            ctx.fill();

            // Wheels
            ctx.fillStyle = '#111';
            ctx.fillRect(state.playerX - 4, PLAYER_Y + 10, 6, 14);
            ctx.fillRect(state.playerX + PLAYER_WIDTH - 2, PLAYER_Y + 10, 6, 14);
            ctx.fillRect(state.playerX - 4, PLAYER_Y + PLAYER_HEIGHT - 24, 6, 14);
            ctx.fillRect(state.playerX + PLAYER_WIDTH - 2, PLAYER_Y + PLAYER_HEIGHT - 24, 6, 14);

            // Headlights
            ctx.fillStyle = '#ffff00';
            ctx.shadowColor = '#ffff00';
            ctx.shadowBlur = 8;
            ctx.fillRect(state.playerX + 4, PLAYER_Y + PLAYER_HEIGHT - 6, 8, 4);
            ctx.fillRect(state.playerX + PLAYER_WIDTH - 12, PLAYER_Y + PLAYER_HEIGHT - 6, 8, 4);
            ctx.shadowBlur = 0;
        }

        // Start screen overlay
        if (!state.started) {
            ctx.fillStyle = 'rgba(10, 10, 26, 0.75)';
            ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

            ctx.fillStyle = '#00e5ff';
            ctx.shadowColor = '#00e5ff';
            ctx.shadowBlur = 16;
            ctx.font = 'bold 13px "Press Start 2P"';
            ctx.textAlign = 'center';
            ctx.fillText('ROAD RUSH', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 40);
            ctx.shadowBlur = 0;

            ctx.fillStyle = '#ffffff';
            ctx.font = '7px "Press Start 2P"';
            ctx.fillText('PRESS START', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 10);
            ctx.fillText('TO PLAY', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 28);

            ctx.fillStyle = '#aaaaaa';
            ctx.font = '6px "Press Start 2P"';
            ctx.fillText('← → or A D to move', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 60);
            ctx.textAlign = 'left';
        }
    }, []);

    // Load images and set render callback
    useEffect(() => {
        const loadAll = async () => {
            try {
                const [road, player, enemy1, enemy2] = await Promise.allSettled([
                    loadImage('/assets/generated/road-tile.dim_256x512.png'),
                    loadImage('/assets/generated/player-car.dim_64x128.png'),
                    loadImage('/assets/generated/enemy-car-1.dim_64x128.png'),
                    loadImage('/assets/generated/enemy-car-2.dim_64x128.png'),
                ]);
                imagesRef.current = {
                    road: road.status === 'fulfilled' ? road.value : null,
                    player: player.status === 'fulfilled' ? player.value : null,
                    enemy1: enemy1.status === 'fulfilled' ? enemy1.value : null,
                    enemy2: enemy2.status === 'fulfilled' ? enemy2.value : null,
                };
            } catch {
                // Images failed to load, fallback drawing will be used
            }
            // Draw initial state after images load
            drawGame(initialState);
        };
        loadAll();
    }, [drawGame, initialState]);

    // Register render callback
    useEffect(() => {
        setRenderCallback(drawGame);
    }, [setRenderCallback, drawGame]);

    // Initial draw
    useEffect(() => {
        drawGame(initialState);
    }, [drawGame, initialState]);

    return (
        <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            className="block"
            style={{ imageRendering: 'pixelated' }}
        />
    );
};

export default GameCanvas;
