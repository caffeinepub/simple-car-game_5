import { useRef, useCallback, useEffect } from 'react';

export const CANVAS_WIDTH = 320;
export const CANVAS_HEIGHT = 560;
export const ROAD_LEFT = 40;
export const ROAD_RIGHT = 280;
export const ROAD_WIDTH = ROAD_RIGHT - ROAD_LEFT;
export const PLAYER_WIDTH = 40;
export const PLAYER_HEIGHT = 72;
export const ENEMY_WIDTH = 40;
export const ENEMY_HEIGHT = 72;
export const PLAYER_Y = CANVAS_HEIGHT - 120;
export const LANE_COUNT = 3;

export interface Enemy {
    id: number;
    x: number;
    y: number;
    type: 0 | 1;
}

export interface GameState {
    running: boolean;
    gameOver: boolean;
    started: boolean;
    playerX: number;
    enemies: Enemy[];
    roadOffset: number;
    score: number;
    speed: number;
    spawnTimer: number;
    spawnInterval: number;
    scoreTimer: number;
    enemyIdCounter: number;
}

export type GameAction =
    | { type: 'START' }
    | { type: 'RESTART' }
    | { type: 'TICK'; delta: number; keys: Set<string> }
    | { type: 'GAME_OVER' };

const INITIAL_SPEED = 220;
const MAX_SPEED = 600;
const SPEED_INCREMENT = 12;
const INITIAL_SPAWN_INTERVAL = 1.8;
const MIN_SPAWN_INTERVAL = 0.55;

const LANE_CENTERS = [
    ROAD_LEFT + ROAD_WIDTH / 6,
    ROAD_LEFT + ROAD_WIDTH / 2,
    ROAD_LEFT + (5 * ROAD_WIDTH) / 6,
];

function getInitialState(): GameState {
    return {
        running: false,
        gameOver: false,
        started: false,
        playerX: CANVAS_WIDTH / 2 - PLAYER_WIDTH / 2,
        enemies: [],
        roadOffset: 0,
        score: 0,
        speed: INITIAL_SPEED,
        spawnTimer: 0,
        spawnInterval: INITIAL_SPAWN_INTERVAL,
        scoreTimer: 0,
        enemyIdCounter: 0,
    };
}

function checkCollision(playerX: number, enemy: Enemy): boolean {
    const px = playerX;
    const py = PLAYER_Y;
    const pw = PLAYER_WIDTH;
    const ph = PLAYER_HEIGHT;
    const ex = enemy.x;
    const ey = enemy.y;
    const ew = ENEMY_WIDTH;
    const eh = ENEMY_HEIGHT;
    const margin = 6;
    return (
        px + margin < ex + ew - margin &&
        px + pw - margin > ex + margin &&
        py + margin < ey + eh - margin &&
        py + ph - margin > ey + margin
    );
}

export function useGameLoop(onGameOver: (score: number) => void) {
    const stateRef = useRef<GameState>(getInitialState());
    const keysRef = useRef<Set<string>>(new Set());
    const rafRef = useRef<number>(0);
    const lastTimeRef = useRef<number>(0);
    const onGameOverRef = useRef(onGameOver);
    onGameOverRef.current = onGameOver;

    // Render callback ref - set by GameCanvas
    const renderRef = useRef<((state: GameState) => void) | null>(null);

    const setRenderCallback = useCallback((cb: (state: GameState) => void) => {
        renderRef.current = cb;
    }, []);

    const tick = useCallback((timestamp: number) => {
        const delta = Math.min((timestamp - lastTimeRef.current) / 1000, 0.05);
        lastTimeRef.current = timestamp;

        const s = stateRef.current;
        if (!s.running || s.gameOver) return;

        // Road scroll
        const newRoadOffset = (s.roadOffset + s.speed * delta) % 512;

        // Player movement
        const playerSpeed = 280;
        let newPlayerX = s.playerX;
        if (keysRef.current.has('ArrowLeft') || keysRef.current.has('a') || keysRef.current.has('A')) {
            newPlayerX = Math.max(ROAD_LEFT + 4, newPlayerX - playerSpeed * delta);
        }
        if (keysRef.current.has('ArrowRight') || keysRef.current.has('d') || keysRef.current.has('D')) {
            newPlayerX = Math.min(ROAD_RIGHT - PLAYER_WIDTH - 4, newPlayerX + playerSpeed * delta);
        }

        // Score timer
        let newScore = s.score;
        const newScoreTimer = s.scoreTimer + delta;
        if (newScoreTimer >= 1) {
            newScore = s.score + 1;
        }

        // Speed increase
        const newSpeed = Math.min(s.speed + SPEED_INCREMENT * delta, MAX_SPEED);
        const newSpawnInterval = Math.max(
            MIN_SPAWN_INTERVAL,
            INITIAL_SPAWN_INTERVAL - (newScore * 0.015)
        );

        // Spawn enemies
        let newEnemies = [...s.enemies];
        let newSpawnTimer = s.spawnTimer + delta;
        let newEnemyIdCounter = s.enemyIdCounter;

        if (newSpawnTimer >= s.spawnInterval) {
            newSpawnTimer = 0;
            const laneIdx = Math.floor(Math.random() * LANE_COUNT);
            const laneX = LANE_CENTERS[laneIdx] - ENEMY_WIDTH / 2;
            const enemyType = Math.random() < 0.5 ? 0 : 1;
            newEnemies.push({
                id: newEnemyIdCounter++,
                x: laneX,
                y: -ENEMY_HEIGHT - 10,
                type: enemyType as 0 | 1,
            });
        }

        // Move enemies
        newEnemies = newEnemies
            .map(e => ({ ...e, y: e.y + newSpeed * delta }))
            .filter(e => e.y < CANVAS_HEIGHT + ENEMY_HEIGHT + 10);

        // Collision detection
        let collided = false;
        for (const enemy of newEnemies) {
            if (checkCollision(newPlayerX, enemy)) {
                collided = true;
                break;
            }
        }

        if (collided) {
            stateRef.current = {
                ...s,
                running: false,
                gameOver: true,
                score: newScore,
                enemies: newEnemies,
                playerX: newPlayerX,
            };
            renderRef.current?.(stateRef.current);
            onGameOverRef.current(newScore);
            return;
        }

        stateRef.current = {
            ...s,
            roadOffset: newRoadOffset,
            playerX: newPlayerX,
            enemies: newEnemies,
            score: newScore,
            scoreTimer: newScoreTimer >= 1 ? newScoreTimer - 1 : newScoreTimer,
            speed: newSpeed,
            spawnTimer: newSpawnTimer,
            spawnInterval: newSpawnInterval,
            enemyIdCounter: newEnemyIdCounter,
        };

        renderRef.current?.(stateRef.current);
        rafRef.current = requestAnimationFrame(tick);
    }, []);

    const startLoop = useCallback(() => {
        lastTimeRef.current = performance.now();
        rafRef.current = requestAnimationFrame(tick);
    }, [tick]);

    const start = useCallback(() => {
        stateRef.current = { ...getInitialState(), running: true, started: true };
        renderRef.current?.(stateRef.current);
        startLoop();
    }, [startLoop]);

    const restart = useCallback(() => {
        cancelAnimationFrame(rafRef.current);
        stateRef.current = { ...getInitialState(), running: true, started: true };
        renderRef.current?.(stateRef.current);
        startLoop();
    }, [startLoop]);

    // Key handlers
    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            keysRef.current.add(e.key);
            // Prevent page scroll on arrow keys
            if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) {
                e.preventDefault();
            }
        };
        const onKeyUp = (e: KeyboardEvent) => {
            keysRef.current.delete(e.key);
        };
        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('keyup', onKeyUp);
        return () => {
            window.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('keyup', onKeyUp);
            cancelAnimationFrame(rafRef.current);
        };
    }, []);

    return {
        stateRef,
        start,
        restart,
        setRenderCallback,
    };
}
