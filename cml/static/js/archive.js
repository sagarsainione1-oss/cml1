// Archive Page JavaScript - Enhanced Version
class ArchiveManager {
    constructor() {
        this.currentPage = 1;
        this.totalPages = 1;
        this.totalEvents = 0;
        this.isLoading = false;
        this.searchTerm = '';
        this.filters = {
            year: 'all',
            type: 'all',
            sort: 'date_desc'
        };
        this.debounceTimer = null;
        
        this.init();
    }
    
    init() {
        this.bindEvents();
        this.checkUrlParams();
        this.loadYearOptions();
        this.loadTypeOptions();
        this.loadEventStats();
        this.loadEvents();
    }
    
    bindEvents() {
        // Search functionality with debounce
        const searchInput = document.getElementById('search-input');
        const searchBtn = document.getElementById('search-btn');
        
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.searchTerm = e.target.value.trim();
                this.debounceSearch();
            });
            
            searchInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.searchEvents();
                }
            });
        }
        
        if (searchBtn) {
            searchBtn.addEventListener('click', () => {
                this.searchEvents();
            });
        }
        
        // Filter changes
        const yearFilter = document.getElementById('year-filter');
        const typeFilter = document.getElementById('type-filter');
        const sortFilter = document.getElementById('sort-filter');
        
        if (yearFilter) {
            yearFilter.addEventListener('change', (e) => {
                this.filters.year = e.target.value;
                this.applyFilters();
            });
        }
        
        if (typeFilter) {
            typeFilter.addEventListener('change', (e) => {
                this.filters.type = e.target.value;
                this.applyFilters();
            });
        }
        
        if (sortFilter) {
            sortFilter.addEventListener('change', (e) => {
                this.filters.sort = e.target.value;
                this.applyFilters();
            });
        }
        
        // Reset filters
        const resetBtn = document.getElementById('reset-filters');
        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                this.resetFilters();
            });
        }
        
        // Pagination
        const prevBtn = document.getElementById('prev-page');
        const nextBtn = document.getElementById('next-page');
        
        if (prevBtn) {
            prevBtn.addEventListener('click', () => {
                this.prevPage();
            });
        }
        
        if (nextBtn) {
            nextBtn.addEventListener('click', () => {
                this.nextPage();
            });
        }
        
        // Year navigation
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('year-btn')) {
                const year = e.target.dataset.year;
                if (year) {
                    this.filters.year = year;
                    document.getElementById('year-filter').value = year;
                    this.applyFilters();
                }
            }
        });
    }
    
    debounceSearch() {
        clearTimeout(this.debounceTimer);
        this.debounceTimer = setTimeout(() => {
            this.searchEvents();
        }, 500);
    }
    
    async loadYearOptions() {
        try {
            const response = await fetch('/api/events/years');
            const years = await response.json();
            
            const yearFilter = document.getElementById('year-filter');
            const yearNav = document.getElementById('year-navigation');
            
            if (yearFilter) {
                years.forEach(year => {
                    const option = document.createElement('option');
                    option.value = year;
                    option.textContent = year;
                    yearFilter.appendChild(option);
                });
            }
            
            if (yearNav) {
                years.forEach(year => {
                    const btn = document.createElement('button');
                    btn.className = 'year-btn';
                    btn.dataset.year = year;
                    btn.textContent = year;
                    yearNav.appendChild(btn);
                });
            }
        } catch (error) {
            console.error('Error loading years:', error);
        }
    }
    
    async loadTypeOptions() {
        try {
            const response = await fetch('/api/events/types');
            const types = await response.json();
            
            const typeFilter = document.getElementById('type-filter');
            if (typeFilter) {
                types.forEach(type => {
                    const option = document.createElement('option');
                    option.value = type;
                    option.textContent = this.getEventTypeName(type);
                    typeFilter.appendChild(option);
                });
            }
        } catch (error) {
            console.error('Error loading types:', error);
        }
    }
    
    async loadEventStats() {
        try {
            const response = await fetch('/api/events/stats');
            const stats = await response.json();
            
            // Update hero stats
            const heroStats = document.querySelector('.hero-stats');
            if (heroStats) {
                heroStats.innerHTML = `
                    <div class="hero-stat">
                        <i class="fas fa-calendar-check"></i>
                        <div>
                            <h3>${stats.total_events || 100}+</h3>
                            <p>Events</p>
                        </div>
                    </div>
                    <div class="hero-stat">
                        <i class="fas fa-users"></i>
                        <div>
                            <h3>${stats.total_participants || 5000}+</h3>
                            <p>Participants</p>
                        </div>
                    </div>
                    <div class="hero-stat">
                        <i class="fas fa-trophy"></i>
                        <div>
                            <h3>${stats.year_stats?.length || 4}</h3>
                            <p>Years</p>
                        </div>
                    </div>
                `;
            }
            
            // Update quick stats
            const quickStats = document.getElementById('archive-stats');
            if (quickStats) {
                const popularEvent = this.getMostPopularEvent(stats);
                quickStats.innerHTML = `
                    <div class="stat-item">
                        <div class="stat-number">${stats.total_events || 100}</div>
                        <div class="stat-label">Total Events</div>
                    </div>
                    <div class="stat-item">
                        <div class="stat-number">${stats.total_participants || 5000}</div>
                        <div class="stat-label">Total Participants</div>
                    </div>
                    <div class="stat-item">
                        <div class="stat-number">${stats.upcoming_events || 0}</div>
                        <div class="stat-label">Upcoming Events</div>
                    </div>
                    <div class="stat-item">
                        <div class="stat-number">${popularEvent.participants || 300}</div>
                        <div class="stat-label">${popularEvent.name || 'Most Popular Event'}</div>
                    </div>
                `;
            }
        } catch (error) {
            console.error('Error loading stats:', error);
        }
    }
    
    getMostPopularEvent(stats) {
        // This would ideally come from API
        return {
            name: "PYCON Conference",
            participants: 300
        };
    }
    
    async loadEvents() {
        if (this.isLoading) return;
        
        this.isLoading = true;
        this.showLoading();
        this.hideNoResults();
        
        try {
            const params = new URLSearchParams({
                page: this.currentPage,
                limit: 12,
                year: this.filters.year,
                type: this.filters.type,
                sort: this.filters.sort
            });
            
            if (this.searchTerm) {
                params.append('search', this.searchTerm);
            }
            
            const response = await fetch(`/api/events/archive?${params}`);
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            
            if (data.events && data.events.length > 0) {
                this.renderEvents(data.events);
                this.totalEvents = data.total;
                this.totalPages = data.total_pages;
                this.updatePagination(data);
                this.updateFilterInfo(data);
                this.updateUrl();
            } else {
                this.showNoResults();
            }
            
        } catch (error) {
            console.error('Error loading events:', error);
            this.showError();
        } finally {
            this.isLoading = false;
            this.hideLoading();
        }
    }
    
    renderEvents(events) {
        const container = document.getElementById('events-container');
        if (!container) return;
        
        container.innerHTML = '';
        
        events.forEach(event => {
            const eventCard = this.createEventCard(event);
            container.appendChild(eventCard);
        });
        
        // Add animation to new cards
        setTimeout(() => {
            const cards = container.querySelectorAll('.event-card');
            cards.forEach((card, index) => {
                card.style.animationDelay = `${index * 0.1}s`;
                card.classList.add('fade-in');
            });
        }, 100);
    }
    
    createEventCard(event) {
        const card = document.createElement('div');
        card.className = 'event-card archive';
        
        const eventDate = new Date(event.date);
        const formattedDate = eventDate.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
        
        const eventType = event.event_type || 'workshop';
        const typeName = this.getEventTypeName(eventType);
        const typeColor = this.getEventTypeColor(eventType);
        
        const imageUrl = this.resolveImageSrc(
            event.image,
            `https://via.placeholder.com/400x250/${this.hexToRgb(typeColor)}/ffffff?text=${encodeURIComponent(typeName)}`
        );
        
        card.innerHTML = `
            <div class="event-badge" style="background: ${typeColor}">
                ${typeName}
            </div>
            <div class="event-image-container">
                <img src="${this.escapeHtml(imageUrl)}" 
                     alt="${event.name}" 
                     class="event-image"
                     loading="lazy"
                     onerror="this.onerror=null; this.src='https://via.placeholder.com/400x250/667eea/ffffff?text=${encodeURIComponent(event.name.substring(0, 30))}'">
            </div>
            <div class="event-content">
                <div class="event-meta">
                    <span class="event-date">
                        <i class="far fa-calendar"></i> ${formattedDate}
                    </span>
                    <span class="event-participants">
                        <i class="fas fa-users"></i> ${event.participants_count || 0}+
                    </span>
                </div>
                <h3 class="event-title">${this.escapeHtml(event.name)}</h3>
                <p class="event-description">${this.escapeHtml(event.description || 'An amazing CML event with great learning and networking opportunities.')}</p>
                <div class="event-info">
                    <span><i class="fas fa-map-marker-alt"></i> ${this.escapeHtml(event.venue || 'CML Center')}</span>
                </div>
                <div class="event-actions">
                    <button class="btn btn-sm" onclick="viewEventDetails(${event.id})" data-event-id="${event.id}">
                        <i class="fas fa-info-circle"></i> View Details
                    </button>
                    <button class="btn btn-outline btn-sm" onclick="shareEvent(${event.id})">
                        <i class="fas fa-share"></i> Share
                    </button>
                </div>
            </div>
        `;
        
        return card;
    }
    
    hexToRgb(hex) {
        // Remove # if present
        hex = hex.replace('#', '');
        
        // Convert 3-digit hex to 6-digit
        if (hex.length === 3) {
            hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
        }
        
        return hex;
    }
    
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    resolveImageSrc(value, fallbackUrl) {
        const imageValue = (value || '').trim();
        if (!imageValue) return fallbackUrl;
        if (/^(https?:|data:)/i.test(imageValue) || imageValue.startsWith('/static/')) {
            return imageValue;
        }
        return `/static/images/events/${imageValue}`;
    }
    
    getEventTypeName(type) {
        const typeMap = {
            'workshop': 'Workshop',
            'seminar': 'Seminar',
            'competition': 'Competition',
            'conference': 'Conference',
            'recruitment': 'Recruitment',
            'community': 'Community Service',
            'cultural': 'Cultural',
            'sports': 'Sports',
            'talk': 'Expert Talk',
            'webinar': 'Webinar',
            'trip': 'Educational Trip'
        };
        
        return typeMap[type] || type.charAt(0).toUpperCase() + type.slice(1);
    }
    
    getEventTypeColor(type) {
        const colorMap = {
            'workshop': '#10B981',
            'seminar': '#2563EB',
            'competition': '#0F172A',
            'conference': '#10B981',
            'recruitment': '#2563EB',
            'community': '#0F172A',
            'cultural': '#2563EB',
            'sports': '#10B981',
            'talk': '#2563EB',
            'webinar': '#2563EB',
            'trip': '#0F172A'
        };
        
        return colorMap[type] || '#10B981';
    }
    
    updatePagination(data) {
        const pagination = document.getElementById('pagination-container');
        const pageNumbers = document.getElementById('page-numbers');
        const prevBtn = document.getElementById('prev-page');
        const nextBtn = document.getElementById('next-page');
        
        if (!pagination || !pageNumbers || !prevBtn || !nextBtn) return;
        
        if (data.total_pages > 1) {
            pagination.style.display = 'flex';
            
            // Update prev/next buttons
            prevBtn.disabled = this.currentPage === 1;
            nextBtn.disabled = this.currentPage === data.total_pages;
            
            // Generate page numbers
            pageNumbers.innerHTML = '';
            const maxPages = 5;
            let startPage = Math.max(1, this.currentPage - Math.floor(maxPages / 2));
            let endPage = startPage + maxPages - 1;
            
            if (endPage > data.total_pages) {
                endPage = data.total_pages;
                startPage = Math.max(1, endPage - maxPages + 1);
            }
            
            // Add first page if not in range
            if (startPage > 1) {
                const firstBtn = document.createElement('button');
                firstBtn.className = 'page-number';
                firstBtn.textContent = '1';
                firstBtn.onclick = () => this.goToPage(1);
                pageNumbers.appendChild(firstBtn);
                
                if (startPage > 2) {
                    const ellipsis = document.createElement('span');
                    ellipsis.textContent = '...';
                    ellipsis.className = 'page-ellipsis';
                    pageNumbers.appendChild(ellipsis);
                }
            }
            
            // Add page numbers
            for (let i = startPage; i <= endPage; i++) {
                const pageBtn = document.createElement('button');
                pageBtn.className = `page-number ${i === this.currentPage ? 'active' : ''}`;
                pageBtn.textContent = i;
                pageBtn.onclick = () => this.goToPage(i);
                pageNumbers.appendChild(pageBtn);
            }
            
            // Add last page if not in range
            if (endPage < data.total_pages) {
                if (endPage < data.total_pages - 1) {
                    const ellipsis = document.createElement('span');
                    ellipsis.textContent = '...';
                    ellipsis.className = 'page-ellipsis';
                    pageNumbers.appendChild(ellipsis);
                }
                
                const lastBtn = document.createElement('button');
                lastBtn.className = 'page-number';
                lastBtn.textContent = data.total_pages;
                lastBtn.onclick = () => this.goToPage(data.total_pages);
                pageNumbers.appendChild(lastBtn);
            }
            
        } else {
            pagination.style.display = 'none';
        }
    }
    
    updateFilterInfo(data) {
        const filterInfo = document.querySelector('.filter-info');
        if (filterInfo) {
            let infoText = `Showing ${data.events.length} of ${data.total} events`;
            
            if (this.filters.year !== 'all') {
                infoText += ` in ${this.filters.year}`;
            }
            
            if (this.filters.type !== 'all') {
                infoText += ` • ${this.getEventTypeName(this.filters.type)}`;
            }
            
            if (this.searchTerm) {
                infoText += ` • Search: "${this.searchTerm}"`;
            }
            
            filterInfo.textContent = infoText;
        }
    }
    
    applyFilters() {
        this.currentPage = 1;
        this.loadEvents();
    }
    
    searchEvents() {
        this.currentPage = 1;
        this.loadEvents();
    }
    
    resetFilters() {
        this.filters = {
            year: 'all',
            type: 'all',
            sort: 'date_desc'
        };
        
        this.searchTerm = '';
        this.currentPage = 1;
        
        // Reset UI
        const yearFilter = document.getElementById('year-filter');
        const typeFilter = document.getElementById('type-filter');
        const sortFilter = document.getElementById('sort-filter');
        const searchInput = document.getElementById('search-input');
        
        if (yearFilter) yearFilter.value = 'all';
        if (typeFilter) typeFilter.value = 'all';
        if (sortFilter) sortFilter.value = 'date_desc';
        if (searchInput) searchInput.value = '';
        
        // Reset year navigation active state
        document.querySelectorAll('.year-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        
        this.loadEvents();
    }
    
    prevPage() {
        if (this.currentPage > 1) {
            this.currentPage--;
            this.loadEvents();
            this.scrollToEvents();
        }
    }
    
    nextPage() {
        if (this.currentPage < this.totalPages) {
            this.currentPage++;
            this.loadEvents();
            this.scrollToEvents();
        }
    }
    
    goToPage(page) {
        this.currentPage = page;
        this.loadEvents();
        this.scrollToEvents();
    }
    
    scrollToEvents() {
        const eventsSection = document.querySelector('.events-section');
        if (eventsSection) {
            eventsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }
    
    updateUrl() {
        const params = new URLSearchParams();
        
        if (this.searchTerm) params.set('search', this.searchTerm);
        if (this.filters.year !== 'all') params.set('year', this.filters.year);
        if (this.filters.type !== 'all') params.set('type', this.filters.type);
        if (this.filters.sort !== 'date_desc') params.set('sort', this.filters.sort);
        if (this.currentPage > 1) params.set('page', this.currentPage);
        
        const newUrl = params.toString() ? 
            `/events/archive?${params.toString()}` : 
            '/events/archive';
        
        window.history.replaceState({}, '', newUrl);
    }
    
    checkUrlParams() {
        const params = new URLSearchParams(window.location.search);
        
        this.searchTerm = params.get('search') || '';
        this.filters.year = params.get('year') || 'all';
        this.filters.type = params.get('type') || 'all';
        this.filters.sort = params.get('sort') || 'date_desc';
        this.currentPage = parseInt(params.get('page')) || 1;
        
        // Update UI
        const searchInput = document.getElementById('search-input');
        const yearFilter = document.getElementById('year-filter');
        const typeFilter = document.getElementById('type-filter');
        const sortFilter = document.getElementById('sort-filter');
        
        if (searchInput && this.searchTerm) {
            searchInput.value = this.searchTerm;
        }
        
        if (yearFilter) {
            yearFilter.value = this.filters.year;
            // Set active state on year navigation
            document.querySelectorAll('.year-btn').forEach(btn => {
                btn.classList.toggle('active', btn.dataset.year === this.filters.year);
            });
        }
        
        if (typeFilter) typeFilter.value = this.filters.type;
        if (sortFilter) sortFilter.value = this.filters.sort;
    }
    
    showLoading() {
        const loadingState = document.getElementById('loading-state');
        const eventsContainer = document.getElementById('events-container');
        
        if (loadingState) loadingState.style.display = 'block';
        if (eventsContainer) eventsContainer.style.opacity = '0.5';
    }
    
    hideLoading() {
        const loadingState = document.getElementById('loading-state');
        const eventsContainer = document.getElementById('events-container');
        
        if (loadingState) loadingState.style.display = 'none';
        if (eventsContainer) eventsContainer.style.opacity = '1';
    }
    
    showNoResults() {
        const noResults = document.getElementById('no-results');
        const eventsContainer = document.getElementById('events-container');
        const pagination = document.getElementById('pagination-container');
        
        if (noResults) {
            noResults.style.display = 'block';
            noResults.innerHTML = `
                <i class="fas fa-calendar-times"></i>
                <h3>No events found</h3>
                <p>Try adjusting your filters or search terms</p>
                <button class="btn btn-outline mt-4" onclick="window.archiveManager.resetFilters()">
                    <i class="fas fa-redo"></i> Reset All Filters
                </button>
            `;
        }
        
        if (eventsContainer) eventsContainer.innerHTML = '';
        if (pagination) pagination.style.display = 'none';
    }
    
    hideNoResults() {
        const noResults = document.getElementById('no-results');
        if (noResults) noResults.style.display = 'none';
    }
    
    showError() {
        const container = document.getElementById('events-container');
        if (container) {
            container.innerHTML = `
                <div class="error-state" style="grid-column: 1 / -1; text-align: center; padding: 4rem 2rem;">
                    <i class="fas fa-exclamation-triangle" style="font-size: 3rem; color: var(--error); margin-bottom: 1rem;"></i>
                    <h3>Oops! Something went wrong</h3>
                    <p>We couldn't load the events. Please try again.</p>
                    <button class="btn" onclick="window.archiveManager.loadEvents()">
                        <i class="fas fa-redo"></i> Try Again
                    </button>
                </div>
            `;
        }
    }
}

// Global functions
function viewEventDetails(eventId) {
    window.location.href = `/event/${eventId}`;
}

function shareEvent(eventId) {
    const eventUrl = `${window.location.origin}/event/${eventId}`;
    const eventTitle = document.querySelector(`[data-event-id="${eventId}"]`)?.closest('.event-card')?.querySelector('.event-title')?.textContent || 'CML Event';
    
    if (navigator.share) {
        navigator.share({
            title: eventTitle,
            text: 'Check out this amazing CML event!',
            url: eventUrl
        }).catch(err => {
            console.log('Error sharing:', err);
            copyToClipboard(eventUrl);
        });
    } else {
        copyToClipboard(eventUrl);
    }
}

function copyToClipboard(text) {
    navigator.clipboard.writeText(text).then(() => {
        // Show notification
        if (window.showNotification) {
            window.showNotification('Event link copied to clipboard!', 'success');
        } else {
            alert('Event link copied to clipboard!');
        }
    }).catch(err => {
        console.error('Failed to copy:', err);
        if (window.showNotification) {
            window.showNotification('Failed to copy link', 'error');
        }
    });
}

// Initialize when page loads
document.addEventListener('DOMContentLoaded', () => {
    window.archiveManager = new ArchiveManager();
    
    // Add click handlers for event actions
    document.addEventListener('click', (e) => {
        if (e.target.closest('[data-event-id]')) {
            const eventId = e.target.closest('[data-event-id]').dataset.eventId;
            if (eventId) viewEventDetails(eventId);
        }
    });
});
