// ── Game State ──
let board = Array(9).fill('');
let currentPlayer = 'X';
let gameActive = true;
let gameMode = 'pvp';       // 'pvp' or 'ai'
let aiDifficulty = 'easy';  // 'easy', 'medium', 'hard'
let scores = { X: 0, O: 0, draw: 0 };

const WINNING_COMBOS = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
    [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
    [0, 4, 8], [2, 4, 6]              // diagonals
];

// AI response delays per difficulty (ms)
const AI_DELAY = { easy: 600, medium: 400, hard: 180 };

// ── DOM Elements ──
const cells = document.querySelectorAll('.cell');
const statusEl = document.getElementById('status');
const scoreX = document.getElementById('score-x');
const scoreO = document.getElementById('score-o');
const scoreDraw = document.getElementById('score-draw');
const difficultySelector = document.getElementById('difficulty-selector');
const boardEl = document.getElementById('board');
const landingEl = document.getElementById('landing');
const gameSectionEl = document.getElementById('game-section');

// ── Landing Page → Game Transition ──
let gameStarted = false;

function startGame() {
    if (gameStarted) return;
    gameStarted = true;

    // Fade out landing
    landingEl.classList.add('landing-hidden');

    // Reveal game section after a short stagger
    setTimeout(() => {
        gameSectionEl.classList.remove('game-hidden');
        gameSectionEl.classList.add('game-visible');
    }, 150);

    // Initialize game state
    resetAll();
    updateStatus();
    syncUI();
}

// Allow Enter key to start
document.addEventListener('keydown', (e) => {
    if (!gameStarted && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        startGame();
    }
});

// ── UI Hooks: Sync body data-attributes ──
function syncUI() {
    // Turn indicator on body for CSS accent system
    document.body.dataset.turn = currentPlayer.toLowerCase();

    // Set hover preview text on empty cells
    cells.forEach(cell => {
        if (!cell.classList.contains('taken')) {
            cell.dataset.preview = currentPlayer;
        } else {
            cell.dataset.preview = '';
        }
    });

    // Scoreboard leading/trailing
    updateScoreboardHighlight();
}

function updateScoreboardHighlight() {
    const cardX = document.getElementById('card-x');
    const cardO = document.getElementById('card-o');
    const cardDraw = document.getElementById('card-draw');

    // Reset
    [cardX, cardO, cardDraw].forEach(c => c.classList.remove('leading', 'trailing'));

    if (scores.X > scores.O) {
        cardX.classList.add('leading');
        cardO.classList.add('trailing');
    } else if (scores.O > scores.X) {
        cardO.classList.add('leading');
        cardX.classList.add('trailing');
    }
    // If tied, neither is leading/trailing — both neutral
}

// ── Mode & Difficulty ──
function setMode(mode) {
    gameMode = mode;

    document.getElementById('btn-pvp').classList.toggle('active', mode === 'pvp');
    document.getElementById('btn-ai').classList.toggle('active', mode === 'ai');
    difficultySelector.classList.toggle('hidden', mode !== 'ai');

    restartGame();
}

function setDifficulty(diff) {
    aiDifficulty = diff;
    document.body.dataset.difficulty = diff;
    document.querySelectorAll('.diff-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.diff === diff);
    });
    restartGame();
}

// ── Cell Click Handler ──
function handleCellClick(index) {
    if (!gameStarted) return;
    if (!gameActive || board[index] !== '') return;
    if (gameMode === 'ai' && currentPlayer === 'O') return;

    makeMove(index, currentPlayer);

    if (gameActive && gameMode === 'ai' && currentPlayer === 'O') {
        const delay = AI_DELAY[aiDifficulty] || 400;
        setTimeout(aiMove, delay);
    }
}

// ── Place a mark ──
function makeMove(index, player) {
    board[index] = player;
    const cell = cells[index];
    cell.textContent = player;
    cell.classList.add('taken', player.toLowerCase());
    cell.dataset.preview = '';

    // Tag AI-placed cells for harder animation
    if (gameMode === 'ai' && player === 'O') {
        cell.classList.add('ai-placed');
        // Board pulse on hard difficulty
        if (aiDifficulty === 'hard') {
            boardEl.classList.add('ai-pulse');
            setTimeout(() => boardEl.classList.remove('ai-pulse'), 500);
        }
    }

    const result = checkResult();
    if (result) {
        endGame(result);
    } else {
        switchPlayer();
    }
}

// ── Switch Turn ──
function switchPlayer() {
    currentPlayer = currentPlayer === 'X' ? 'O' : 'X';
    updateStatus();
    syncUI();
}

// ── Update Status Bar ──
function updateStatus() {
    statusEl.className = 'status';
    document.body.classList.remove('game-won', 'game-draw');

    if (gameMode === 'ai' && currentPlayer === 'O') {
        statusEl.textContent = 'AI is thinking\u2026';
        statusEl.classList.add('o-turn', 'thinking');
    } else {
        const label = (gameMode === 'ai' && currentPlayer === 'X') ? 'Your' : `Player ${currentPlayer}'s`;
        statusEl.textContent = `${label} Turn`;
        statusEl.classList.add(currentPlayer === 'X' ? 'x-turn' : 'o-turn');
    }
}

// ── Check for Winner or Draw ──
function checkResult() {
    for (const combo of WINNING_COMBOS) {
        const [a, b, c] = combo;
        if (board[a] && board[a] === board[b] && board[a] === board[c]) {
            return { winner: board[a], combo };
        }
    }
    if (board.every(cell => cell !== '')) {
        return { winner: 'draw', combo: null };
    }
    return null;
}

// ── End Game ──
function endGame(result) {
    gameActive = false;

    cells.forEach(cell => cell.classList.add('game-over'));

    statusEl.className = 'status';

    if (result.winner === 'draw') {
        statusEl.textContent = "It's a Draw!";
        statusEl.classList.add('draw');
        document.body.classList.add('game-draw');
        scores.draw++;
        scoreDraw.textContent = scores.draw;
        animateScore(scoreDraw);
    } else {
        const winLabel = (gameMode === 'ai' && result.winner === 'O') ? 'AI' :
                         (gameMode === 'ai' && result.winner === 'X') ? 'You' :
                         `Player ${result.winner}`;
        statusEl.textContent = `${winLabel} Won!`;
        statusEl.classList.add('winner', result.winner === 'X' ? 'x-turn' : 'o-turn');
        document.body.classList.add('game-won');
        document.body.dataset.turn = result.winner.toLowerCase();

        result.combo.forEach(i => cells[i].classList.add('win-cell'));

        scores[result.winner]++;
        (result.winner === 'X' ? scoreX : scoreO).textContent = scores[result.winner];
        animateScore(result.winner === 'X' ? scoreX : scoreO);
    }

    updateScoreboardHighlight();
}

// ── Score Pop Animation ──
function animateScore(el) {
    el.classList.remove('pop');
    // Force reflow for re-trigger
    void el.offsetWidth;
    el.classList.add('pop');
}

// ── Restart (new round) ──
function restartGame() {
    board = Array(9).fill('');
    currentPlayer = 'X';
    gameActive = true;

    document.body.classList.remove('game-won', 'game-draw');

    cells.forEach(cell => {
        cell.textContent = '';
        cell.className = 'cell';
        cell.dataset.preview = 'X';
    });

    updateStatus();
    syncUI();
}

// ── Full Reset ──
function resetAll() {
    scores = { X: 0, O: 0, draw: 0 };
    scoreX.textContent = '0';
    scoreO.textContent = '0';
    scoreDraw.textContent = '0';
    restartGame();
}

// ════════════════════════════════
//          AI LOGIC
// ════════════════════════════════

function aiMove() {
    if (!gameActive) return;

    let index;
    switch (aiDifficulty) {
        case 'easy':   index = aiEasy();   break;
        case 'medium': index = aiMedium(); break;
        case 'hard':   index = aiHard();   break;
    }

    if (index !== undefined && index !== -1) {
        makeMove(index, 'O');
    }
}

// ── Easy: Random empty cell ──
function aiEasy() {
    const available = board.map((v, i) => v === '' ? i : null).filter(v => v !== null);
    return available[Math.floor(Math.random() * available.length)];
}

// ── Medium: Win if possible, block if needed, else random ──
function aiMedium() {
    // 70% chance to play smart, 30% random
    if (Math.random() < 0.3) return aiEasy();

    // Try to win
    const winMove = findBestMove('O');
    if (winMove !== -1) return winMove;

    // Block opponent
    const blockMove = findBestMove('X');
    if (blockMove !== -1) return blockMove;

    // Take center if free
    if (board[4] === '') return 4;

    return aiEasy();
}

// ── Hard: Minimax (unbeatable) ──
function aiHard() {
    // Try to win immediately
    const winMove = findBestMove('O');
    if (winMove !== -1) return winMove;

    // Block immediately
    const blockMove = findBestMove('X');
    if (blockMove !== -1) return blockMove;

    // Use minimax for best play
    let bestScore = -Infinity;
    let bestIndex = -1;

    for (let i = 0; i < 9; i++) {
        if (board[i] === '') {
            board[i] = 'O';
            const score = minimax(board, 0, false, -Infinity, Infinity);
            board[i] = '';
            if (score > bestScore) {
                bestScore = score;
                bestIndex = i;
            }
        }
    }
    return bestIndex;
}

function minimax(state, depth, isMaximizing, alpha, beta) {
    const result = checkWinner(state);
    if (result !== null) {
        if (result === 'O') return 10 - depth;
        if (result === 'X') return depth - 10;
        return 0; // draw
    }

    if (isMaximizing) {
        let best = -Infinity;
        for (let i = 0; i < 9; i++) {
            if (state[i] === '') {
                state[i] = 'O';
                best = Math.max(best, minimax(state, depth + 1, false, alpha, beta));
                state[i] = '';
                alpha = Math.max(alpha, best);
                if (beta <= alpha) break;
            }
        }
        return best;
    } else {
        let best = Infinity;
        for (let i = 0; i < 9; i++) {
            if (state[i] === '') {
                state[i] = 'X';
                best = Math.min(best, minimax(state, depth + 1, true, alpha, beta));
                state[i] = '';
                beta = Math.min(beta, best);
                if (beta <= alpha) break;
            }
        }
        return best;
    }
}

// Helper: check winner on arbitrary state
function checkWinner(state) {
    for (const [a, b, c] of WINNING_COMBOS) {
        if (state[a] && state[a] === state[b] && state[a] === state[c]) {
            return state[a];
        }
    }
    if (state.every(cell => cell !== '')) return 'draw';
    return null;
}

// Helper: find a move that completes a line for `player`
function findBestMove(player) {
    for (const [a, b, c] of WINNING_COMBOS) {
        const line = [board[a], board[b], board[c]];
        if (line.filter(v => v === player).length === 2 && line.includes('')) {
            const emptyIdx = [a, b, c][line.indexOf('')];
            return emptyIdx;
        }
    }
    return -1;
}

// ── Keyboard Support ──
document.addEventListener('keydown', (e) => {
    if (!gameStarted) return;
    if (e.key === 'r' || e.key === 'R') restartGame();
    const numpadMap = { '7': 0, '8': 1, '9': 2, '4': 3, '5': 4, '6': 5, '1': 6, '2': 7, '3': 8 };
    if (numpadMap[e.key] !== undefined) handleCellClick(numpadMap[e.key]);
});

// ── Initialize (deferred — game logic waits for Start) ──
// Landing is visible by default; game section is hidden.
