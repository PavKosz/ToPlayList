class ToPlayList {
    constructor() {
        this.games = this.loadGames();
        this.filteredGames = [...this.games];
        this.currentFilter = {
            priority: '',
            status: '',
            search: ''
        };
        this.initializeEventListeners();
        this.render();
    }

    initializeEventListeners() {
        document.getElementById('addBtn').addEventListener('click', () => this.addGame());
        document.getElementById('gameTitle').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addGame();
        });
        document.getElementById('searchInput').addEventListener('input', (e) => {
            this.currentFilter.search = e.target.value.toLowerCase();
            this.applyFilters();
        });
        document.getElementById('priorityFilter').addEventListener('change', (e) => {
            this.currentFilter.priority = e.target.value;
            this.applyFilters();
        });
        document.getElementById('statusFilter').addEventListener('change', (e) => {
            this.currentFilter.status = e.target.value;
            this.applyFilters();
        });
        document.getElementById('clearFilters').addEventListener('click', () => this.clearFilters());
    }

    addGame() {
        const title = document.getElementById('gameTitle').value.trim();
        const priority = document.getElementById('gamePriority').value;
        const genre = document.getElementById('gameGenre').value;

        if (!title) {
            alert('Please enter a game title!');
            return;
        }

        const game = {
            id: Date.now(),
            title,
            priority,
            genre,
            status: 'backlog',
            dateAdded: new Date().toLocaleDateString()
        };

        this.games.unshift(game);
        this.saveGames();
        this.applyFilters();

        document.getElementById('gameTitle').value = '';
        document.getElementById('gamePriority').value = 'medium';
        document.getElementById('gameGenre').value = 'action';
    }

    deleteGame(id) {
        if (confirm('Remove this game from your list?')) {
            this.games = this.games.filter(g => g.id !== id);
            this.saveGames();
            this.applyFilters();
        }
    }

    updateGameStatus(id, newStatus) {
        const game = this.games.find(g => g.id === id);
        if (game) {
            game.status = newStatus;
            this.saveGames();
            this.applyFilters();
        }
    }

    applyFilters() {
        this.filteredGames = this.games.filter(game => {
            const matchesSearch = game.title.toLowerCase().includes(this.currentFilter.search);
            const matchesPriority = !this.currentFilter.priority || game.priority === this.currentFilter.priority;
            const matchesStatus = !this.currentFilter.status || game.status === this.currentFilter.status;
            return matchesSearch && matchesPriority && matchesStatus;
        });
        this.render();
    }

    clearFilters() {
        document.getElementById('searchInput').value = '';
        document.getElementById('priorityFilter').value = '';
        document.getElementById('statusFilter').value = '';
        this.currentFilter = { priority: '', status: '', search: '' };
        this.applyFilters();
    }

    getPriorityEmoji(priority) {
        const emojis = {
            urgent: '🔴',
            high: '🟠',
            medium: '🟡',
            low: '🟢'
        };
        return emojis[priority] || '⚪';
    }

    getGenreEmoji(genre) {
        const emojis = {
            action: '⚔️',
            rpg: '🗡️',
            strategy: '♟️',
            puzzle: '🧩',
            shooter: '🔫',
            sports: '⚽',
            adventure: '🗺️',
            horror: '👻',
            simulation: '🎛️',
            other: '🎮'
        };
        return emojis[genre] || '🎮';
    }

    getStatusEmoji(status) {
        const emojis = {
            playing: '🎮',
            backlog: '📋',
            completed: '✅'
        };
        return emojis[status] || '❓';
    }

    createGameElement(game) {
        const li = document.createElement('li');
        li.className = 'game-item';
        li.innerHTML = `
            <div class="game-info">
                <div class="game-title">${this.escapeHtml(game.title)}</div>
                <div class="game-meta">
                    <span class="badge priority-${game.priority}">
                        ${this.getPriorityEmoji(game.priority)} ${game.priority.charAt(0).toUpperCase() + game.priority.slice(1)}
                    </span>
                    <span class="badge">
                        ${this.getGenreEmoji(game.genre)} ${game.genre.charAt(0).toUpperCase() + game.genre.slice(1)}
                    </span>
                    <span class="badge">
                        📅 ${game.dateAdded}
                    </span>
                </div>
            </div>
            <div class="game-actions">
                ${this.getStatusButtons(game)}
                <button class="delete-btn" onclick="toPlayList.deleteGame(${game.id})">🗑️ Delete</button>
            </div>
        `;
        return li;
    }

    getStatusButtons(game) {
        let buttons = '';
        if (game.status !== 'playing') {
            buttons += `<button class="status-btn" onclick="toPlayList.updateGameStatus(${game.id}, 'playing')">▶️ Playing</button>`;
        }
        if (game.status !== 'backlog') {
            buttons += `<button class="status-btn" onclick="toPlayList.updateGameStatus(${game.id}, 'backlog')">📋 Backlog</button>`;
        }
        if (game.status !== 'completed') {
            buttons += `<button class="status-btn" onclick="toPlayList.updateGameStatus(${game.id}, 'completed')">✅ Completed</button>`;
        }
        return buttons;
    }

    render() {
        const playingList = document.getElementById('playingList');
        const backlogList = document.getElementById('backlogList');
        const completedList = document.getElementById('completedList');

        playingList.innerHTML = '';
        backlogList.innerHTML = '';
        completedList.innerHTML = '';

        const playing = this.filteredGames.filter(g => g.status === 'playing');
        const backlog = this.filteredGames.filter(g => g.status === 'backlog');
        const completed = this.filteredGames.filter(g => g.status === 'completed');

        if (playing.length === 0) {
            playingList.innerHTML = '<li class="empty-state">No games being played. Start your next adventure!</li>';
        } else {
            playing.forEach(game => playingList.appendChild(this.createGameElement(game)));
        }

        if (backlog.length === 0) {
            backlogList.innerHTML = '<li class="empty-state">No games in backlog</li>';
        } else {
            backlog.forEach(game => backlogList.appendChild(this.createGameElement(game)));
        }

        if (completed.length === 0) {
            completedList.innerHTML = '<li class="empty-state">No games completed yet. Get playing!</li>';
        } else {
            completed.forEach(game => completedList.appendChild(this.createGameElement(game)));
        }

        this.updateStats();
    }

    updateStats() {
        document.getElementById('totalGames').textContent = this.games.length;
        document.getElementById('playingCount').textContent = this.games.filter(g => g.status === 'playing').length;
        document.getElementById('backlogCount').textContent = this.games.filter(g => g.status === 'backlog').length;
        document.getElementById('completedCount').textContent = this.games.filter(g => g.status === 'completed').length;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    saveGames() {
        localStorage.setItem('toPlayList', JSON.stringify(this.games));
    }

    loadGames() {
        const saved = localStorage.getItem('toPlayList');
        return saved ? JSON.parse(saved) : [];
    }
}

let toPlayList = new ToPlayList();
