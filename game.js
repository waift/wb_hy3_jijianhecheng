// 音效系统 - 使用 Web Audio API 生成合成音效
class SoundManager {
    constructor() {
        this.audioContext = null;
        this.initialized = false;
    }

    init() {
        if (this.initialized) return;
        
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            this.initialized = true;
        } catch (e) {
            console.warn('Web Audio API 不支持:', e);
        }
    }

    // 播放合并音效
    playMergeSound(value) {
        if (!this.initialized) this.init();
        if (!this.audioContext) return;

        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        // 根据合并后的数值调整音调
        const baseFreq = 200 + Math.log2(value) * 50;
        oscillator.frequency.setValueAtTime(baseFreq, this.audioContext.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(baseFreq * 1.5, this.audioContext.currentTime + 0.1);

        oscillator.type = 'sine';
        
        gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.2);

        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + 0.2);
    }

    // 播放移动音效
    playMoveSound() {
        if (!this.initialized) this.init();
        if (!this.audioContext) return;

        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        oscillator.frequency.setValueAtTime(150, this.audioContext.currentTime);
        oscillator.type = 'sine';
        
        gainNode.gain.setValueAtTime(0.1, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.1);

        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + 0.1);
    }

    // 播放游戏结束音效
    playGameOverSound() {
        if (!this.initialized) this.init();
        if (!this.audioContext) return;

        // 播放下降的音调表示失败
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        oscillator.frequency.setValueAtTime(400, this.audioContext.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(100, this.audioContext.currentTime + 0.5);
        oscillator.type = 'sawtooth';
        
        gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.5);

        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + 0.5);
    }

    // 播放胜利音效
    playWinSound() {
        if (!this.initialized) this.init();
        if (!this.audioContext) return;

        // 播放上升的音调序列表示胜利
        const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
        
        notes.forEach((freq, index) => {
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();

            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);

            oscillator.frequency.setValueAtTime(freq, this.audioContext.currentTime + index * 0.1);
            oscillator.type = 'sine';
            
            gainNode.gain.setValueAtTime(0, this.audioContext.currentTime + index * 0.1);
            gainNode.gain.linearRampToValueAtTime(0.3, this.audioContext.currentTime + index * 0.1 + 0.05);
            gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + index * 0.1 + 0.3);

            oscillator.start(this.audioContext.currentTime + index * 0.1);
            oscillator.stop(this.audioContext.currentTime + index * 0.1 + 0.3);
        });
    }
}

// 游戏主类
class Game2048 {
    constructor() {
        this.size = 4;
        this.grid = [];
        this.score = 0;
        this.won = false;
        this.over = false;
        this.keepPlaying = false;
        this.previousState = null;
        
        this.soundManager = new SoundManager();
        
        this.tileContainer = document.getElementById('tile-container');
        this.scoreDisplay = document.getElementById('score');
        this.gameMessage = document.getElementById('game-message');
        this.messageText = document.getElementById('message-text');
        
        this.setup();
        this.bindEvents();
        this.newGame();
    }

    setup() {
        // 初始化网格
        for (let i = 0; i < this.size; i++) {
            this.grid[i] = [];
            for (let j = 0; j < this.size; j++) {
                this.grid[i][j] = null;
            }
        }
    }

    bindEvents() {
        // 键盘事件
        document.addEventListener('keydown', (e) => {
            if (this.over && !this.keepPlaying) return;
            
            let moved = false;
            switch (e.key) {
                case 'ArrowUp':
                    moved = this.move('up');
                    break;
                case 'ArrowDown':
                    moved = this.move('down');
                    break;
                case 'ArrowLeft':
                    moved = this.move('left');
                    break;
                case 'ArrowRight':
                    moved = this.move('right');
                    break;
            }
            
            if (moved) {
                this.soundManager.playMoveSound();
            }
            
            e.preventDefault();
        });

        // 触摸事件
        let touchStartX, touchStartY;
        const gameContainer = document.querySelector('.game-container');
        
        gameContainer.addEventListener('touchstart', (e) => {
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
            e.preventDefault();
        });
        
        gameContainer.addEventListener('touchmove', (e) => {
            e.preventDefault();
        });
        
        gameContainer.addEventListener('touchend', (e) => {
            if (!touchStartX || !touchStartY) return;
            
            const touchEndX = e.changedTouches[0].clientX;
            const touchEndY = e.changedTouches[0].clientY;
            
            const dx = touchEndX - touchStartX;
            const dy = touchEndY - touchStartY;
            
            if (Math.abs(dx) > Math.abs(dy)) {
                if (dx > 50) {
                    this.move('right');
                } else if (dx < -50) {
                    this.move('left');
                }
            } else {
                if (dy > 50) {
                    this.move('down');
                } else if (dy < -50) {
                    this.move('up');
                }
            }
            
            touchStartX = null;
            touchStartY = null;
            e.preventDefault();
        });

        // 按钮事件
        document.getElementById('new-game').addEventListener('click', () => this.newGame());
        document.getElementById('undo').addEventListener('click', () => this.undo());
        document.getElementById('retry').addEventListener('click', () => this.newGame());
        document.getElementById('keep-playing').addEventListener('click', () => {
            this.keepPlaying = true;
            this.gameMessage.classList.remove('active');
        });
    }

    newGame() {
        this.setup();
        this.score = 0;
        this.won = false;
        this.over = false;
        this.keepPlaying = false;
        this.previousState = null;
        
        this.updateScore();
        this.clearTiles();
        this.gameMessage.classList.remove('active');
        
        // 添加两个初始方块
        this.addRandomTile();
        this.addRandomTile();
        
        this.renderTiles();
    }

    saveState() {
        this.previousState = {
            grid: JSON.parse(JSON.stringify(this.grid)),
            score: this.score
        };
    }

    undo() {
        if (!this.previousState) return;
        
        this.grid = this.previousState.grid;
        this.score = this.previousState.score;
        this.over = false;
        this.won = false;
        
        this.updateScore();
        this.renderTiles();
    }

    addRandomTile() {
        const emptyCells = [];
        
        for (let i = 0; i < this.size; i++) {
            for (let j = 0; j < this.size; j++) {
                if (!this.grid[i][j]) {
                    emptyCells.push({x: i, y: j});
                }
            }
        }
        
        if (emptyCells.length > 0) {
            const randomCell = emptyCells[Math.floor(Math.random() * emptyCells.length)];
            this.grid[randomCell.x][randomCell.y] = Math.random() < 0.9 ? 2 : 4;
        }
    }

    move(direction) {
        this.saveState();
        
        let moved = false;
        const newGrid = JSON.parse(JSON.stringify(this.grid));
        
        // 根据方向处理移动
        switch (direction) {
            case 'up':
                moved = this.moveUp(newGrid);
                break;
            case 'down':
                moved = this.moveDown(newGrid);
                break;
            case 'left':
                moved = this.moveLeft(newGrid);
                break;
            case 'right':
                moved = this.moveRight(newGrid);
                break;
        }
        
        if (moved) {
            this.grid = newGrid;
            this.addRandomTile();
            this.renderTiles();
            this.updateScore();
            
            if (this.isGameWon()) {
                if (!this.won && !this.keepPlaying) {
                    this.soundManager.playWinSound();
                    this.showMessage('你赢了！', true);
                    this.won = true;
                }
            } else if (this.isGameOver()) {
                this.soundManager.playGameOverSound();
                this.showMessage('游戏结束！', false);
                this.over = true;
            }
        } else {
            this.previousState = null;
        }
        
        return moved;
    }

    moveUp(grid) {
        let moved = false;
        
        for (let j = 0; j < this.size; j++) {
            const column = [];
            for (let i = 0; i < this.size; i++) {
                if (grid[i][j]) {
                    column.push(grid[i][j]);
                }
            }
            
            const merged = this.mergeTiles(column);
            
            for (let i = 0; i < this.size; i++) {
                if (grid[i][j] !== (merged[i] || null)) {
                    moved = true;
                }
                grid[i][j] = merged[i] || null;
            }
        }
        
        return moved;
    }

    moveDown(grid) {
        let moved = false;
        
        for (let j = 0; j < this.size; j++) {
            const column = [];
            for (let i = this.size - 1; i >= 0; i--) {
                if (grid[i][j]) {
                    column.push(grid[i][j]);
                }
            }
            
            const merged = this.mergeTiles(column);
            merged.reverse();
            
            for (let i = this.size - 1; i >= 0; i--) {
                if (grid[i][j] !== (merged[this.size - 1 - i] || null)) {
                    moved = true;
                }
                grid[i][j] = merged[this.size - 1 - i] || null;
            }
        }
        
        return moved;
    }

    moveLeft(grid) {
        let moved = false;
        
        for (let i = 0; i < this.size; i++) {
            const row = [];
            for (let j = 0; j < this.size; j++) {
                if (grid[i][j]) {
                    row.push(grid[i][j]);
                }
            }
            
            const merged = this.mergeTiles(row);
            
            for (let j = 0; j < this.size; j++) {
                if (grid[i][j] !== (merged[j] || null)) {
                    moved = true;
                }
                grid[i][j] = merged[j] || null;
            }
        }
        
        return moved;
    }

    moveRight(grid) {
        let moved = false;
        
        for (let i = 0; i < this.size; i++) {
            const row = [];
            for (let j = this.size - 1; j >= 0; j--) {
                if (grid[i][j]) {
                    row.push(grid[i][j]);
                }
            }
            
            const merged = this.mergeTiles(row);
            merged.reverse();
            
            for (let j = this.size - 1; j >= 0; j--) {
                if (grid[i][j] !== (merged[this.size - 1 - j] || null)) {
                    moved = true;
                }
                grid[i][j] = merged[this.size - 1 - j] || null;
            }
        }
        
        return moved;
    }

    mergeTiles(tiles) {
        const result = [];
        
        for (let i = 0; i < tiles.length; i++) {
            if (result.length === 0) {
                result.push(tiles[i]);
            } else {
                const lastTile = result[result.length - 1];
                
                if (lastTile === tiles[i]) {
                    const mergedValue = lastTile * 2;
                    result[result.length - 1] = mergedValue;
                    this.score += mergedValue;
                    this.soundManager.playMergeSound(mergedValue);
                    i++;
                } else {
                    result.push(tiles[i]);
                }
            }
        }
        
        return result;
    }

    isGameWon() {
        for (let i = 0; i < this.size; i++) {
            for (let j = 0; j < this.size; j++) {
                if (this.grid[i][j] === 2048) {
                    return true;
                }
            }
        }
        return false;
    }

    isGameOver() {
        for (let i = 0; i < this.size; i++) {
            for (let j = 0; j < this.size; j++) {
                if (!this.grid[i][j]) {
                    return false;
                }
                
                if (i < this.size - 1 && this.grid[i][j] === this.grid[i + 1][j]) {
                    return false;
                }
                
                if (j < this.size - 1 && this.grid[i][j] === this.grid[i][j + 1]) {
                    return false;
                }
            }
        }
        return true;
    }

    updateScore() {
        this.scoreDisplay.textContent = this.score;
    }

    showMessage(text, showKeepPlaying) {
        this.messageText.textContent = text;
        this.gameMessage.classList.add('active');
        
        const keepPlayingBtn = document.getElementById('keep-playing');
        if (showKeepPlaying) {
            keepPlayingBtn.style.display = 'block';
        } else {
            keepPlayingBtn.style.display = 'none';
        }
    }

    clearTiles() {
        while (this.tileContainer.firstChild) {
            this.tileContainer.removeChild(this.tileContainer.firstChild);
        }
    }

    renderTiles() {
        this.clearTiles();
        
        const containerWidth = this.tileContainer.offsetWidth;
        const tileGap = 15;
        const tileSize = (containerWidth - tileGap * (this.size + 1)) / this.size;
        
        for (let i = 0; i < this.size; i++) {
            for (let j = 0; j < this.size; j++) {
                const value = this.grid[i][j];
                
                if (value) {
                    const tile = document.createElement('div');
                    tile.className = 'tile';
                    tile.textContent = value;
                    tile.dataset.row = i;
                    tile.dataset.col = j;
                    
                    // 设置位置
                    const x = tileGap + j * (tileSize + tileGap);
                    const y = tileGap + i * (tileSize + tileGap);
                    
                    tile.style.width = tileSize + 'px';
                    tile.style.height = tileSize + 'px';
                    tile.style.left = x + 'px';
                    tile.style.top = y + 'px';
                    
                    // 设置背景色
                    tile.style.background = this.getTileColor(value);
                    tile.style.color = value <= 4 ? '#000' : '#fff';
                    
                    // 添加动画
                    if (value === 2 || value === 4) {
                        tile.classList.add('tile-new');
                    }
                    
                    this.tileContainer.appendChild(tile);
                }
            }
        }
    }

    getTileColor(value) {
        const colors = {
            2: '#f8f8f8',
            4: '#e8e8e8',
            8: '#d0d0d0',
            16: '#b8b8b8',
            32: '#a0a0a0',
            64: '#888',
            128: '#700',
            256: '#900',
            512: '#b00',
            1024: '#d00',
            2048: '#f00'
        };
        
        return colors[value] || '#000';
    }
}

// 初始化游戏
window.addEventListener('load', () => {
    const game = new Game2048();
});