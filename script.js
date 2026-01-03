// ===================================
// State Management
// ===================================
const state = {
    currentFilter: 'all',
    searchQuery: '',
    favorites: new Set(),
    theme: 'light'
};

// ===================================
// DOM Elements
// ===================================
const elements = {
    searchInput: document.getElementById('searchInput'),
    filterButtons: document.querySelectorAll('.filter-btn'),
    cards: document.querySelectorAll('.card'),
    resultsCount: document.getElementById('resultsCount'),
    themeToggle: document.getElementById('themeToggle'),
    stockGrid: document.getElementById('stockGrid'),
    favoriteButtons: document.querySelectorAll('.favorite-btn')
};

// ===================================
// Theme Management
// ===================================

/**
 * Initialize theme from localStorage or system preference
 */
function initializeTheme() {
    // Check localStorage first
    const savedTheme = localStorage.getItem('theme');

    // If no saved theme, check system preference
    if (!savedTheme) {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        state.theme = prefersDark ? 'dark' : 'light';
    } else {
        state.theme = savedTheme;
    }

    applyTheme(state.theme);
}

/**
 * Apply theme to the document
 * @param {string} theme - 'light' or 'dark'
 */
function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);

    // Update theme toggle icon
    const themeIcon = elements.themeToggle.querySelector('.theme-icon');
    themeIcon.textContent = theme === 'dark' ? '☀️' : '🌙';

    // Update aria-label for accessibility
    elements.themeToggle.setAttribute(
        'aria-label', 
        theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
    );

    // Save to localStorage
    localStorage.setItem('theme', theme);
}

/**
 * Toggle between light and dark themes
 */
function toggleTheme() {
    state.theme = state.theme === 'light' ? 'dark' : 'light';
    applyTheme(state.theme);
}

// ===================================
// Search Functionality
// ===================================

/**
 * Filter cards based on search query
 * @param {string} query - Search term entered by user
 */
function handleSearch(query) {
    state.searchQuery = query.toLowerCase().trim();
    filterCards();
}

/**
 * Debounce function to limit search frequency
 * @param {Function} func - Function to debounce
 * @param {number} wait - Delay in milliseconds
 */
function debounce(func, wait) {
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

// ===================================
// Filter Functionality
// ===================================

/**
 * Handle filter button clicks
 * @param {string} filterType - Filter type ('all', 'free', 'premium', 'both')
 */
function handleFilterClick(filterType) {
    state.currentFilter = filterType;

    // Update active button styling
    elements.filterButtons.forEach(btn => {
        if (btn.dataset.filter === filterType) {
            btn.classList.add('active');
            btn.setAttribute('aria-pressed', 'true');
        } else {
            btn.classList.remove('active');
            btn.setAttribute('aria-pressed', 'false');
        }
    });

    filterCards();
}

/**
 * Main filtering logic that combines search and filter type
 */
function filterCards() {
    let visibleCount = 0;

    elements.cards.forEach(card => {
        const cardType = card.dataset.type;
        const cardTitle = card.querySelector('.card-title').textContent.toLowerCase();
        const cardDescription = card.querySelector('.card-description').textContent.toLowerCase();
        const cardTags = card.dataset.categories.toLowerCase();

        // Check if card matches filter type
        let matchesFilter = false;
        switch(state.currentFilter) {
            case 'all':
                matchesFilter = true;
                break;
            case 'free':
                matchesFilter = cardType === 'free';
                break;
            case 'premium':
                matchesFilter = cardType === 'premium';
                break;
            case 'both':
                matchesFilter = cardType === 'both';
                break;
        }

        // Check if card matches search query
        const matchesSearch = state.searchQuery === '' || 
                            cardTitle.includes(state.searchQuery) || 
                            cardDescription.includes(state.searchQuery) ||
                            cardTags.includes(state.searchQuery);

        // Show or hide card based on both conditions
        if (matchesFilter && matchesSearch) {
            card.classList.remove('hidden');
            visibleCount++;
        } else {
            card.classList.add('hidden');
        }
    });

    // Update results count
    updateResultsCount(visibleCount);
}

/**
 * Update the results count display
 * @param {number} count - Number of visible cards
 */
function updateResultsCount(count) {
    elements.resultsCount.textContent = count;

    // Announce to screen readers
    const announcement = `${count} website${count !== 1 ? 's' : ''} found`;
    announceToScreenReader(announcement);
}

// ===================================
// Favorites Management
// ===================================

/**
 * Initialize favorites from localStorage
 */
function initializeFavorites() {
    const savedFavorites = localStorage.getItem('favorites');
    if (savedFavorites) {
        state.favorites = new Set(JSON.parse(savedFavorites));

        // Apply saved favorites to UI
        state.favorites.forEach(siteName => {
            const card = findCardByTitle(siteName);
            if (card) {
                const favoriteBtn = card.querySelector('.favorite-btn');
                favoriteBtn.classList.add('active');
                favoriteBtn.setAttribute('aria-label', `Remove ${siteName} from favorites`);
            }
        });
    }
}

/**
 * Toggle favorite status for a website
 * @param {HTMLElement} button - The favorite button that was clicked
 */
function toggleFavorite(button) {
    const card = button.closest('.card');
    const siteName = card.querySelector('.card-title').textContent;

    if (state.favorites.has(siteName)) {
        // Remove from favorites
        state.favorites.delete(siteName);
        button.classList.remove('active');
        button.setAttribute('aria-label', `Add ${siteName} to favorites`);
        announceToScreenReader(`${siteName} removed from favorites`);
    } else {
        // Add to favorites
        state.favorites.add(siteName);
        button.classList.add('active');
        button.setAttribute('aria-label', `Remove ${siteName} from favorites`);
        announceToScreenReader(`${siteName} added to favorites`);
    }

    // Save to localStorage
    saveFavorites();
}

/**
 * Save favorites to localStorage
 */
function saveFavorites() {
    localStorage.setItem('favorites', JSON.stringify([...state.favorites]));
}

/**
 * Find card element by site title
 * @param {string} title - Site title to search for
 * @returns {HTMLElement|null} - Card element or null
 */
function findCardByTitle(title) {
    return Array.from(elements.cards).find(card => 
        card.querySelector('.card-title').textContent === title
    );
}

// ===================================
// Keyboard Navigation
// ===================================

/**
 * Handle keyboard navigation for cards
 * @param {KeyboardEvent} event - Keyboard event
 */
function handleCardKeyboard(event) {
    if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        const link = event.currentTarget.querySelector('.card-link');
        if (link) {
            link.click();
        }
    }
}

/**
 * Make cards keyboard navigable
 */
function setupKeyboardNavigation() {
    elements.cards.forEach(card => {
        // Make card focusable
        card.setAttribute('tabindex', '0');

        // Add keyboard event listener
        card.addEventListener('keydown', handleCardKeyboard);
    });
}

// ===================================
// Accessibility Utilities
// ===================================

/**
 * Announce message to screen readers
 * @param {string} message - Message to announce
 */
function announceToScreenReader(message) {
    // Create or get announcement element
    let announcer = document.getElementById('sr-announcer');
    if (!announcer) {
        announcer = document.createElement('div');
        announcer.id = 'sr-announcer';
        announcer.className = 'sr-only';
        announcer.setAttribute('role', 'status');
        announcer.setAttribute('aria-live', 'polite');
        announcer.setAttribute('aria-atomic', 'true');
        document.body.appendChild(announcer);
    }

    // Clear and set new message
    announcer.textContent = '';
    setTimeout(() => {
        announcer.textContent = message;
    }, 100);
}

// ===================================
// Event Listeners Setup
// ===================================

/**
 * Initialize all event listeners
 */
function initializeEventListeners() {
    // Search input with debounce
    const debouncedSearch = debounce((event) => {
        handleSearch(event.target.value);
    }, 300);

    elements.searchInput.addEventListener('input', debouncedSearch);

    // Filter buttons
    elements.filterButtons.forEach(button => {
        button.addEventListener('click', () => {
            handleFilterClick(button.dataset.filter);
        });

        // Initialize aria-pressed attribute
        button.setAttribute('aria-pressed', button.classList.contains('active') ? 'true' : 'false');
    });

    // Theme toggle
    elements.themeToggle.addEventListener('click', toggleTheme);

    // Favorite buttons
    elements.favoriteButtons.forEach(button => {
        button.addEventListener('click', (event) => {
            event.preventDefault();
            toggleFavorite(button);
        });
    });

    // Listen for system theme changes
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
        if (!localStorage.getItem('theme')) {
            state.theme = e.matches ? 'dark' : 'light';
            applyTheme(state.theme);
        }
    });
}

// ===================================
// Animation on Scroll (Optional Enhancement)
// ===================================

/**
 * Add scroll animations to cards
 */
function setupScrollAnimations() {
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    }, observerOptions);

    // Observe all cards
    elements.cards.forEach(card => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(20px)';
        card.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
        observer.observe(card);
    });
}

// ===================================
// Initialization
// ===================================

/**
 * Initialize the application
 */
function init() {
    // Initialize theme
    initializeTheme();

    // Initialize favorites
    initializeFavorites();

    // Setup event listeners
    initializeEventListeners();

    // Setup keyboard navigation
    setupKeyboardNavigation();

    // Setup scroll animations (comment out if not desired)
    setupScrollAnimations();

    // Initialize results count
    updateResultsCount(elements.cards.length);

    console.log('✅ Stock Footage Hub initialized successfully');
}

// ===================================
// Run Application
// ===================================

// Wait for DOM to be fully loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

// ===================================
// Export functions for testing (if needed)
// ===================================
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        handleSearch,
        handleFilterClick,
        toggleFavorite,
        toggleTheme
    };
}