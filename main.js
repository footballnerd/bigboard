// ===================================
// Player links
// ===================================
async function playerLinks(){
    document.addEventListener('click', async(e) => {
        const row = e.target.closest('.player-row');
        if (!row || e.target.closest('.share-cell, .player-share-button')) return;
        e.preventDefault();
        // Create widget
        await createWidget();
        // Fetch player data
        const player = row.dataset.player;
        const url = `/players/${player.replace(/ /g,'-').replace(/'/g,'').toLowerCase()}.html`;
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const html = await response.text();
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const card = doc.querySelector('.widget-card');
        const sub = card.querySelector('.player-sub');
        sub.innerHTML = `<a href="${url}">&#10551;</a> ` + sub.innerHTML;
        document.querySelector('#widgetContent').outerHTML = `
            <div>
                ${card.outerHTML}
            </div>`;
        // Build player links
        const playerPageLinks = ["Overview","Statistics","Advanced","Compare"];
        document.querySelector('.bbh-current').innerHTML = playerPageLinks.map(i => 
            `<a href="${url}" class="button button-sub" style="flex:1;">${i}</a>`
        ).join(' ');
        // Remove the "overall ranking history" text
        document.querySelector('.bbh-heading').remove();
        // Close widget
        document.querySelector('.player-widget-close').innerHTML = "X";
        document.querySelector('.player-widget-close').style.border = "3px solid #DC262D";
        document.querySelector('.player-widget-close').style.background = "#171719";
        document.querySelector('.player-widget-container').addEventListener('click', async(e) =>{
            const target = e.target;
            const isContainer = target.classList.contains('player-widget-container');
            const isX = target.classList.contains('player-widget-close');
            const closeClick = (isContainer || isX);
            if (closeClick) document.querySelector('.player-widget-container').remove();
        });
    });
};

async function createWidget(){
    const widget = document.createElement('div');
    widget.classList.add('player-widget-container');
    widget.innerHTML = `
        <div class="player-widget-box">
            <div class="player-widget-close"></div>
            <div class="player-widget-content" id="widgetContent">
                <div class="loading-small"><img src="/img/loading.gif"></div>
            </div>
        </div>
        `;
    document.body.appendChild(widget);
}

async function tableTooltips(){
    document.addEventListener('DOMContentLoaded', () => {
        const tooltip = document.createElement('div');
        tooltip.id = 'floating-header-tooltip';
        tooltip.setAttribute('role', 'tooltip');
        document.body.appendChild(tooltip);

        let active = null;

        function positionTooltip() {
            if (!active) return;

            const rect = active.getBoundingClientRect();
            const width = tooltip.offsetWidth;
            const height = tooltip.offsetHeight;
            const margin = 12;

            // Center on icon, but stay inside viewport
            const left = Math.max(margin, Math.min(
                rect.left + rect.width / 2 - width / 2,
                window.innerWidth - width - margin
            ));

            // Prefer below; flip above if necessary
            let top = rect.bottom + 10;
            if (top + height > window.innerHeight - margin) {
                top = rect.top - height - 10;
            }

            tooltip.style.left = `${left}px`;
            tooltip.style.top = `${Math.max(margin, top)}px`;
        }

        function showTooltip(element) {
            active = element;
            tooltip.textContent = element.dataset.tooltip;
            tooltip.style.display = 'block';
            positionTooltip();
        }

        function hideTooltip(element) {
            if (active !== element) return;
            active = null;
            tooltip.style.display = 'none';
        }

        document.querySelectorAll('.header-help[data-tooltip]')
            .forEach(element => {
                element.addEventListener('mouseenter', () =>
                    showTooltip(element));
                element.addEventListener('mouseleave', () =>
                    hideTooltip(element));
                element.addEventListener('focus', () =>
                    showTooltip(element));
                element.addEventListener('blur', () =>
                    hideTooltip(element));

                // Avoid accidentally sorting the column
                element.addEventListener('click', event =>
                    event.stopPropagation());
            });

        window.addEventListener('scroll', positionTooltip, true);
        window.addEventListener('resize', positionTooltip);
    });
}

// ===================================
// Ranking navigation
// ===================================
function controlsToggle() {
    const rankingTabs = document.querySelectorAll('.ranking-tab');
    const ranksByPosition = document.getElementById('ranksByPosition');
    const ranksBySchool = document.getElementById('ranksBySchool');

    function setActiveControl(mode) {
        rankingTabs.forEach(tab => {
            const active = tab.dataset.mode === mode;
            tab.classList.toggle('active', active);
            tab.setAttribute('aria-pressed', String(active));
        });

        if (ranksByPosition) ranksByPosition.hidden = mode !== 'position';
        if (ranksBySchool) ranksBySchool.hidden = mode !== 'school';
    }

    rankingTabs.forEach(tab => {
        tab.addEventListener('click', () => setActiveControl(tab.dataset.mode));
    });

    // Match the navigation mode to the current page, including direct visits.
    const mode = window.location.pathname.startsWith('/schools/')
        ? 'school'
        : 'position';
    setActiveControl(mode);
}

// ===================================
// Independent player search
// ===================================
function controlsSearch() {
    const searchInput = document.querySelector('#searchBox input');
    if (!searchInput) return;

    function filterRows() {
        const query = searchInput.value.trim().toLowerCase();
        const terms = query ? query.split(/\s+/) : [];

        document.querySelectorAll('#boardBody > .player-row, #mobileList > .player-row').forEach(row => {
            const searchable = [
                row.dataset.player,
                row.dataset.school,
                row.dataset.position,
                row.querySelector('.tag')?.textContent
            ].filter(Boolean).join(' ').toLowerCase();

            row.hidden = !terms.every(term => searchable.includes(term));
        });
    }

    searchInput.addEventListener('input', filterRows);
    // Keep results synchronized if the browser restores a search value.
    window.addEventListener('pageshow', filterRows);
    filterRows();
}

function controlsSchoolSelector() {
    const selector = document.getElementById("schoolSelector");

    if (!selector) return;

    selector.addEventListener("change", function () {
        if (this.value) {
            window.location.href = this.value;
        }
    });
}

function sourcesButton(){
    const button = document.querySelector('#sourcesButton');
    if (!button) return;
    button.addEventListener('click', async() => {
        await createWidget();

        
    });
}

// ===================================
// Prospect sharing
// ===================================
function playerSharing() {
    let activeButton = null;
    const menu = document.createElement('div');
    menu.className = 'player-share-menu';
    menu.hidden = true;
    menu.setAttribute('aria-label', 'Share prospect');
    menu.innerHTML = `
        <a class="player-share-option" data-platform="x" target="_blank" rel="noopener noreferrer">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3l-4.9-7.4L5.5 22H2.3l7.3-8.4L1.8 2h6.5l4.4 6.7L18.9 2zm-1.1 18h1.7L7.4 3.9H5.5L17.8 20z"/></svg>
            <span>Share on X</span>
        </a>
        <a class="player-share-option" data-platform="bluesky" target="_blank" rel="noopener noreferrer">
            <svg viewBox="0 0 600 530" aria-hidden="true"><path fill="currentColor" d="M135.7 44.1C202.2 93.9 273.5 194.8 300 249.6c26.5-54.8 97.8-155.7 164.3-205.5C512.3 8.2 590-19.6 590 69.1c0 17.7-10.2 148.4-16.2 169.7-20.8 74.1-96.6 93-164 81.5 117.8 20.1 147.8 86.4 83.1 152.7-122.9 126-176.6-31.6-190.4-71.9-2.5-7.4-3.7-10.8-2.5-7.9-1.2-2.9-0.1.5-2.6 7.9-13.8 40.3-67.5 197.9-190.4 71.9-64.7-66.3-34.7-132.6 83.1-152.7-67.4 11.5-143.2-7.4-164-81.5C20.2 217.5 10 86.8 10 69.1 10-19.6 87.7 8.2 135.7 44.1z"/></svg>
            <span>Share on Bluesky</span>
        </a>
        <button type="button" class="player-share-option" data-platform="copy">Copy link</button>
    `;
    document.body.appendChild(menu);

    function closeMenu(returnFocus = false) {
        if (!activeButton) return;
        const button = activeButton;
        button.setAttribute('aria-expanded', 'false');
        menu.hidden = true;
        activeButton = null;
        if (returnFocus) button.focus();
    }

    document.addEventListener('click', async event => {
        const button = event.target.closest('.player-share-button');
        if (button) {
            event.stopPropagation();
            if (activeButton === button) {
                closeMenu();
                return;
            }
            closeMenu();
            activeButton = button;
            button.setAttribute('aria-expanded', 'true');
            const data = button.dataset;
            const url = new URL(data.shareUrl, window.location.origin);
            const trend = data.shareTrend === '' ? 'Unavailable'
                : Number(data.shareTrend) < 0 ? `▲ ${Math.abs(Number(data.shareTrend))}`
                : Number(data.shareTrend) > 0 ? `▼ ${Number(data.shareTrend)}` : '—';
            const post = `${data.shareName} | ${data.shareSchool} | ${data.sharePosition}\n2027 NFL Draft Consensus\nOverall: #${data.shareRank}\nPosition: ${data.sharePosition}${data.sharePosRank}\n14-day trend: ${trend}`;
            menu.querySelectorAll('a[data-platform]').forEach(link => {
                const platform = link.dataset.platform;
                const sharedUrl = new URL(url);
                sharedUrl.searchParams.set('utm_source', platform);
                sharedUrl.searchParams.set('utm_medium', 'social');
                const text = `${post}\n${sharedUrl.href}`;
                const intent = new URL(platform === 'x'
                    ? 'https://twitter.com/intent/tweet'
                    : 'https://bsky.app/intent/compose');
                intent.searchParams.set('text', text);
                link.href = intent.href;
            });
            menu.dataset.url = url.href;
            menu.hidden = false;
            const rect = button.getBoundingClientRect();
            const width = menu.offsetWidth;
            const height = menu.offsetHeight;
            menu.style.left = `${Math.max(8, Math.min(rect.right - width, window.innerWidth - width - 8))}px`;
            menu.style.top = `${rect.bottom + height + 8 <= window.innerHeight
                ? rect.bottom + 4 : Math.max(8, rect.top - height - 4)}px`;
            menu.querySelector('a').focus();
            return;
        }
        if (menu.contains(event.target)) {
            const option = event.target.closest('[data-platform]');
            if (!option) return;
            if (option.dataset.platform === 'copy') {
                const url = menu.dataset.url;
                try {
                    await navigator.clipboard.writeText(url);
                    option.textContent = 'Copied';
                    setTimeout(() => { option.textContent = 'Copy link'; }, 1500);
                } catch {
                    window.prompt('Copy player link', url);
                    closeMenu(true);
                }
            } else {
                closeMenu(true);
            }
            return;
        }
        closeMenu();
    });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && activeButton) closeMenu(true);
    });
    window.addEventListener('scroll', () => closeMenu(), true);
    window.addEventListener('resize', () => closeMenu());
}

// ===================================
// Initialize
// ===================================
controlsToggle();
controlsSearch();
controlsSchoolSelector();
playerLinks();
tableTooltips();
sourcesButton();
playerSharing();