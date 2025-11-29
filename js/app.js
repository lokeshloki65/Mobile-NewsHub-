class NewsApp {
    constructor() {
        this.currentCategory = 'general';
        this.currentCountry = 'us';
        this.currentLanguage = 'en';
        this.currentState = '';
        this.savedArticles = new Set();
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadNews();
        this.loadTheme();
        this.loadSavedArticles();
    }

    setupEventListeners() {
        // Category buttons
        document.querySelectorAll('.category-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.category-btn').forEach(b => 
                    b.classList.remove('active')
                );
                e.target.classList.add('active');
                this.currentCategory = e.target.dataset.category;
                this.loadNews();
            });
        });

        // Filters
        document.getElementById('countrySelect').addEventListener('change', (e) => {
            this.currentCountry = e.target.value;
            // Show state filter only for India
            const stateGroup = document.getElementById('stateFilterGroup');
            stateGroup.style.display = e.target.value === 'in' ? 'block' : 'none';
            this.loadNews();
        });

        document.getElementById('languageSelect').addEventListener('change', (e) => {
            this.currentLanguage = e.target.value;
            this.loadNews();
        });

        document.getElementById('stateSelect').addEventListener('change', (e) => {
            this.currentState = e.target.value;
            this.loadNews();
        });

        // Search
        document.getElementById('searchBtn').addEventListener('click', () => {
            document.getElementById('searchContainer').classList.toggle('hidden');
        });

        document.getElementById('searchInput').addEventListener('input', 
            this.debounce((e) => {
                if (e.target.value.length > 2) {
                    this.searchNews(e.target.value);
                }
            }, 500)
        );

        document.getElementById('searchCloseBtn').addEventListener('click', () => {
            document.getElementById('searchContainer').classList.add('hidden');
            document.getElementById('searchInput').value = '';
            this.loadNews();
        });

        // Theme toggle
        document.getElementById('themeToggle').addEventListener('click', () => {
            this.toggleTheme();
        });

        // Settings
        document.getElementById('profileBtn').addEventListener('click', () => {
            document.getElementById('settingsModal').classList.remove('hidden');
        });

        document.getElementById('closeSettings').addEventListener('click', () => {
            document.getElementById('settingsModal').classList.add('hidden');
        });

        document.getElementById('clearCache').addEventListener('click', () => {
            newsAPI.clearCache();
            personalization.clearHistory();
            alert('Cache cleared!');
        });

        // Bottom navigation
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                const page = e.currentTarget.dataset.page;
                this.navigateTo(page);
            });
        });
    }

    async loadNews() {
        this.showLoader();

        try {
            const articles = await newsAPI.fetchNews({
                category: this.currentCategory,
                country: this.currentCountry,
                language: this.currentLanguage,
                state: this.currentState
            });

            // Apply personalization
            const personalizedArticles = personalization.getRecommendations(articles);
            this.displayNews(personalizedArticles);
        } catch (error) {
            console.error('Error loading news:', error);
            this.showError();
        } finally {
            this.hideLoader();
        }
    }

    async searchNews(query) {
        this.showLoader();

        try {
            const articles = await newsAPI.fetchNews({
                query: query,
                language: this.currentLanguage
            });
            this.displayNews(articles);
        } catch (error) {
            console.error('Error searching news:', error);
            this.showError();
        } finally {
            this.hideLoader();
        }
    }

    displayNews(articles) {
        const newsGrid = document.getElementById('newsGrid');
        newsGrid.innerHTML = '';

        if (!articles || articles.length === 0) {
            document.getElementById('noResults').classList.remove('hidden');
            return;
        }

        document.getElementById('noResults').classList.add('hidden');

        articles.forEach(article => {
            const card = this.createNewsCard(article);
            newsGrid.appendChild(card);
        });
    }

    createNewsCard(article) {
        const card = document.createElement('div');
        card.className = 'news-card';

        const isSaved = this.savedArticles.has(article.url);
        const timeAgo = this.getTimeAgo(article.publishedAt);

        card.innerHTML = `
            <img src="${article.image}" alt="${article.title}" class="news-image" 
                 onerror="this.src='https://via.placeholder.com/400x200?text=No+Image'">
            <div class="news-content">
                <div class="news-meta">
                    <span class="news-source">${article.source}</span>
                    <span>${timeAgo}</span>
                </div>
                <h3 class="news-title">${article.title}</h3>
                <p class="news-description">${article.description || ''}</p>
                <div class="news-actions">
                    <button class="btn-save ${isSaved ? 'saved' : ''}" data-url="${article.url}">
                        <i class="fas fa-bookmark"></i>
                    </button>
                    <button class="btn-read">Read More</button>
                </div>
            </div>
        `;

        // Save button
        card.querySelector('.btn-save').addEventListener('click', (e) => {
            e.stopPropagation();
            this.toggleSave(article, e.target);
        });

        // Read more button
        card.querySelector('.btn-read').addEventListener('click', () => {
            this.openArticle(article);
        });

        return card;
    }

    async toggleSave(article, button) {
        if (this.savedArticles.has(article.url)) {
            this.savedArticles.delete(article.url);
            button.classList.remove('saved');
            // Remove from Firebase
        } else {
            this.savedArticles.add(article.url);
            button.classList.add('saved');
            await userPrefs.saveArticle(article);
        }
        localStorage.setItem('savedArticles', 
            JSON.stringify([...this.savedArticles])
        );
    }

    async loadSavedArticles() {
        const saved = localStorage.getItem('savedArticles');
        if (saved) {
            this.savedArticles = new Set(JSON.parse(saved));
        }
    }

    openArticle(article) {
        personalization.trackRead(article);
        window.open(article.url, '_blank');
    }

    navigateTo(page) {
        document.querySelectorAll('.nav-item').forEach(item => 
            item.classList.remove('active')
        );
        event.target.closest('.nav-item').classList.add('active');

        switch(page) {
            case 'home':
                this.loadNews();
                break;
            case 'saved':
                this.showSavedArticles();
                break;
            case 'categories':
                // Show categories page
                break;
            case 'settings':
                document.getElementById('settingsModal').classList.remove('hidden');
                break;
        }
    }

    async showSavedArticles() {
        const saved = await userPrefs.getSavedArticles();
        const articles = saved.map(s => s.article);
        this.displayNews(articles);
    }

    toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);

        const icon = document.querySelector('#themeToggle i');
        icon.className = newTheme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
    }

    loadTheme() {
        const theme = localStorage.getItem('theme') || 'light';
        document.documentElement.setAttribute('data-theme', theme);
        const icon = document.querySelector('#themeToggle i');
        icon.className = theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
    }

    showLoader() {
        document.getElementById('loader').style.display = 'flex';
        document.getElementById('newsGrid').style.display = 'none';
    }

    hideLoader() {
        document.getElementById('loader').style.display = 'none';
        document.getElementById('newsGrid').style.display = 'grid';
    }

    showError() {
        document.getElementById('noResults').classList.remove('hidden');
    }

    getTimeAgo(date) {
        const seconds = Math.floor((new Date() - new Date(date)) / 1000);
        
        const intervals = {
            year: 31536000,
            month: 2592000,
            week: 604800,
            day: 86400,
            hour: 3600,
            minute: 60
        };

        for (const [unit, secondsInUnit] of Object.entries(intervals)) {
            const interval = Math.floor(seconds / secondsInUnit);
            if (interval >= 1) {
                return `${interval} ${unit}${interval > 1 ? 's' : ''} ago`;
            }
        }
        return 'Just now';
    }

    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    const app = new NewsApp();
});

// Service Worker for PWA
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js')
        .then(reg => console.log('Service Worker registered'))
        .catch(err => console.log('Service Worker registration failed'));
}