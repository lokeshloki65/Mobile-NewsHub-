// Firebase Configuration
const firebaseConfig = {
  apiKey: "AIzaSyAyffofGDbuiZA5Al_OiWJ434QF5dkV77A",
    authDomain: "food-app-1b963.firebaseapp.com",
    projectId: "food-app-1b963",
    storageBucket: "food-app-1b963.firebasestorage.app",
    messagingSenderId: "494960335200",
    appId: "1:494960335200:web:ada6ae92d18fa5d52f6605"
  };
// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const auth = firebase.auth();

// Anonymous Sign In
auth.signInAnonymously().catch(error => {
    console.error("Auth error:", error);
});

// User Preferences Manager
class UserPreferences {
    constructor() {
        this.userId = null;
        auth.onAuthStateChanged(user => {
            if (user) {
                this.userId = user.uid;
                this.loadPreferences();
            }
        });
    }

    async savePreference(key, value) {
        if (!this.userId) return;
        try {
            await db.collection('userPreferences').doc(this.userId).set({
                [key]: value,
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            }, { merge: true });
        } catch (error) {
            console.error("Error saving preference:", error);
        }
    }

    async loadPreferences() {
        if (!this.userId) return {};
        try {
            const doc = await db.collection('userPreferences').doc(this.userId).get();
            return doc.exists ? doc.data() : {};
        } catch (error) {
            console.error("Error loading preferences:", error);
            return {};
        }
    }

    async saveArticle(article) {
        if (!this.userId) return;
        try {
            await db.collection('savedArticles').add({
                userId: this.userId,
                article: article,
                savedAt: firebase.firestore.FieldValue.serverTimestamp()
            });
        } catch (error) {
            console.error("Error saving article:", error);
        }
    }

    async getSavedArticles() {
        if (!this.userId) return [];
        try {
            const snapshot = await db.collection('savedArticles')
                .where('userId', '==', this.userId)
                .orderBy('savedAt', 'desc')
                .get();
            return snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
        } catch (error) {
            console.error("Error getting saved articles:", error);
            return [];
        }
    }

    async removeArticle(articleId) {
        try {
            await db.collection('savedArticles').doc(articleId).delete();
        } catch (error) {
            console.error("Error removing article:", error);
        }
    }
}

const userPrefs = new UserPreferences();