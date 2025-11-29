class NewsAPI {
    constructor() {
        // Free News APIs
        this.APIs = {
            newsapi: {
                key: '8fa48be3e6994e73b8fb90be2adcecb5', // Get from newsapi.org
                baseUrl: 'https://newsapi.org/v2/',
                endpoints: {
                    topHeadlines: 'top-headlines',
                    everything: 'everything'
                }
            },
            gnews: {
                key: '1fe57c5b85b56a0e0f98d866da2d139e', // Get from gnews.io
                baseUrl: 'https://gnews.io/api/v4/',
                endpoints: {
                    topHeadlines: 'top-headlines',
                    search: 'search'
                }
            }
        };
        
        this.currentAPI = 'newsapi';
        this.cache = new Map();
        this.cacheExpiry = 10 * 60 * 1000; // 10 minutes
    }

    async fetchNews(params = {}) {
        const cacheKey = JSON.stringify(params);
        
        // Check cache
        if (this.cache.has(cacheKey)) {
            const cached = this.cache.get(cacheKey);
            if (Date.now() - cached.timestamp < this.cacheExpiry) {
                return cached.data;
            }
        }

        try {
            let data;
            if (this.currentAPI === 'newsapi') {
                data = await this.fetchFromNewsAPI(params);
            } else {
                data = await this.fetchFromGNews(params);
            }

            // Cache the result
            this.cache.set(cacheKey, {
                data: data,
                timestamp: Date.now()
            });

            return data;
        } catch (error) {
            console.error('Error fetching news:', error);
            // Try alternative API
            this.currentAPI = this.currentAPI === 'newsapi' ? 'gnews' : 'newsapi';
            return this.fetchNews(params);
        }
    }

    async fetchFromNewsAPI(params) {
        const {
            category = 'general',
            country = 'us',
            language = 'en',
            query = '',
            state = ''
        } = params;

        let url = `${this.APIs.newsapi.baseUrl}`;
        
        if (query) {
            url += `${this.APIs.newsapi.endpoints.everything}?q=${encodeURIComponent(query)}`;
            if (language) url += `&language=${language}`;
        } else {
            url += `${this.APIs.newsapi.endpoints.topHeadlines}?country=${country}`;
            if (category) url += `&category=${category}`;
        }

        // Add state/region to query if provided
        if (state) {
            url += `&q=${encodeURIComponent(state)}`;
        }

        url += `&apiKey=${this.APIs.newsapi.key}&pageSize=20`;

        const response = await fetch(url);
        const data = await response.json();

        if (data.status === 'error') {
            throw new Error(data.message);
        }

        return this.normalizeNewsAPIData(data.articles);
    }

    async fetchFromGNews(params) {
        const {
            category = 'general',
            country = 'us',
            language = 'en',
            query = ''
        } = params;

        let url = `${this.APIs.gnews.baseUrl}`;
        
        if (query) {
            url += `${this.APIs.gnews.endpoints.search}?q=${encodeURIComponent(query)}`;
        } else {
            url += `${this.APIs.gnews.endpoints.topHeadlines}?category=${category}`;
        }

        url += `&lang=${language}&country=${country}&token=${this.APIs.gnews.key}&max=20`;

        const response = await fetch(url);
        const data = await response.json();

        return this.normalizeGNewsData(data.articles);
    }

    normalizeNewsAPIData(articles) {
        return articles.map(article => ({
            title: article.title,
            description: article.description,
            content: article.content,
            url: article.url,
            image: article.urlToImage || 'assets/images/placeholder.jpg',
            source: article.source.name,
            publishedAt: new Date(article.publishedAt),
            author: article.author
        }));
    }

    normalizeGNewsData(articles) {
        return articles.map(article => ({
            title: article.title,
            description: article.description,
            content: article.content,
            url: article.url,
            image: article.image || 'assets/images/placeholder.jpg',
            source: article.source.name,
            publishedAt: new Date(article.publishedAt),
            author: article.source.name
        }));
    }

    clearCache() {
        this.cache.clear();
    }
}

const newsAPI = new NewsAPI();