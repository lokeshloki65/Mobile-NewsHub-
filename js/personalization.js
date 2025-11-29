class Personalization {
    constructor() {
        this.readingHistory = [];
        this.preferences = {
            favoriteCategories: [],
            favoriteSources: [],
            savedArticles: []
        };
        this.loadFromStorage();
    }

    trackRead(article) {
        this.readingHistory.unshift({
            ...article,
            readAt: new Date()
        });

        // Keep only last 50 articles
        if (this.readingHistory.length > 50) {
            this.readingHistory = this.readingHistory.slice(0, 50);
        }

        this.saveToStorage();
        this.updatePreferences(article);
    }

    updatePreferences(article) {
        // Track favorite categories
        if (article.category) {
            const categoryIndex = this.preferences.favoriteCategories.findIndex(
                c => c.name === article.category
            );
            
            if (categoryIndex >= 0) {
                this.preferences.favoriteCategories[categoryIndex].count++;
            } else {
                this.preferences.favoriteCategories.push({
                    name: article.category,
                    count: 1
                });
            }
        }

        // Track favorite sources
        if (article.source) {
            const sourceIndex = this.preferences.favoriteSources.findIndex(
                s => s.name === article.source
            );
            
            if (sourceIndex >= 0) {
                this.preferences.favoriteSources[sourceIndex].count++;
            } else {
                this.preferences.favoriteSources.push({
                    name: article.source,
                    count: 1
                });
            }
        }

        this.saveToStorage();
    }

    getRecommendations(articles) {
        // Sort by favorite sources and categories
        return articles.sort((a, b) => {
            const aScore = this.calculateScore(a);
            const bScore = this.calculateScore(b);
            return bScore - aScore;
        });
    }

    calculateScore(article) {
        let score = 0;

        // Check favorite categories
        const category = this.preferences.favoriteCategories.find(
            c => c.name === article.category
        );
        if (category) score += category.count * 2;

        // Check favorite sources
        const source = this.preferences.favoriteSources.find(
            s => s.name === article.source
        );
        if (source) score += source.count;

        return score;
    }

    saveToStorage() {
        localStorage.setItem('readingHistory', JSON.stringify(this.readingHistory));
        localStorage.setItem('preferences', JSON.stringify(this.preferences));
    }

    loadFromStorage() {
        const history = localStorage.getItem('readingHistory');
        const prefs = localStorage.getItem('preferences');

        if (history) this.readingHistory = JSON.parse(history);
        if (prefs) this.preferences = JSON.parse(prefs);
    }

    clearHistory() {
        this.readingHistory = [];
        this.preferences = {
            favoriteCategories: [],
            favoriteSources: [],
            savedArticles: []
        };
        this.saveToStorage();
    }
}

const personalization = new Personalization();