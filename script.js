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
        // API search: call external game API and show results
        document.getElementById('apiSearchBtn').addEventListener('click', () => {
            const q = document.getElementById('apiSearchInput').value.trim();
            if (q) this.searchGames(q);
        });
        document.getElementById('apiSearchInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                const q = e.target.value.trim();
                if (q) this.searchGames(q);
            }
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

        // RAWG API key save/clear
        const keyInput = document.getElementById('rawgKeyInput');
        const saveBtn = document.getElementById('saveRawgKey');
        const clearBtn = document.getElementById('clearRawgKey');
        if (keyInput) {
            const existing = localStorage.getItem('rawgApiKey') || '';
            keyInput.value = existing;
        }
        if (saveBtn) saveBtn.addEventListener('click', () => {
            const val = document.getElementById('rawgKeyInput').value.trim();
            localStorage.setItem('rawgApiKey', val);
            alert('RAWG API key saved.');
        });
        if (clearBtn) clearBtn.addEventListener('click', () => {
            localStorage.removeItem('rawgApiKey');
            if (document.getElementById('rawgKeyInput')) document.getElementById('rawgKeyInput').value = '';
            alert('RAWG API key cleared.');
        });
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

    // Add a game coming from an external API search result
    addGameFromApi(apiGame) {
        const title = apiGame.name || 'Unknown Title';
        const genre = (apiGame.genres && apiGame.genres[0] && apiGame.genres[0].slug) || 'other';
        const game = {
            id: Date.now(),
            title,
            priority: 'medium',
            genre,
            status: 'backlog',
            dateAdded: new Date().toLocaleDateString(),
            meta: {
                released: apiGame.released || '',
                rating: apiGame.rating || 0,
                image: apiGame.background_image || ''
            }
        };

        this.games.unshift(game);
        this.saveGames();
        this.applyFilters();
    }

    // Search games using RAWG API. Reads API key from localStorage 'rawgApiKey'.
    async searchGames(query) {
        const RAWG_API_KEY = localStorage.getItem('rawgApiKey') || '';
        const resultsContainer = document.getElementById('searchResults');
        resultsContainer.innerHTML = 'Searching...';
        try {
            const keyParam = RAWG_API_KEY ? `&key=${RAWG_API_KEY}` : '';
            const url = `https://api.rawg.io/api/games?search=${encodeURIComponent(query)}${keyParam}&page_size=10`;
            const res = await fetch(url);
            if (!res.ok) throw new Error('API error');
            const data = await res.json();
            const results = data.results || [];
            this.renderSearchResults(results);
        } catch (err) {
            resultsContainer.innerHTML = 'Error searching. Check network or API key.';
            console.error(err);
        }
    }

    renderSearchResults(results) {
        const resultsContainer = document.getElementById('searchResults');
        resultsContainer.innerHTML = '';
        if (!results.length) {
            resultsContainer.innerHTML = '<div class="no-results">No results</div>';
            return;
        }
        results.forEach(g => {
            const item = document.createElement('div');
            item.className = 'search-item';
            item.innerHTML = `
                <div class="search-thumb">${g.background_image ? `<img src="${g.background_image}" alt="${this.escapeHtml(g.name)}" />` : ''}</div>
                <div class="search-body">
                    <div class="search-title">${this.escapeHtml(g.name)}</div>
                    <div class="search-meta">${g.released ? `Released: ${g.released}` : ''} ${g.rating ? `• Rating: ${g.rating}` : ''}</div>
                </div>
                <div class="search-actions">
                    <button class="add-from-api" data-id="${g.id}">Add</button>
                </div>
            `;
            const btn = item.querySelector('.add-from-api');
            btn.addEventListener('click', () => this.addGameFromApi(g));
            resultsContainer.appendChild(item);
        });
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
        const apiSearch = document.getElementById('apiSearchInput');
        if (apiSearch) apiSearch.value = '';
        const resultsContainer = document.getElementById('searchResults');
        if (resultsContainer) resultsContainer.innerHTML = '';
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
