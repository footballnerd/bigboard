// Read the build ID from the generated preview metadata. Old pages fall back
// to a single version per page load until they are rebuilt.
const socialVersion = (() => {
    for (const tag of document.querySelectorAll('meta[property="og:image"], meta[name="twitter:image"]')) {
        try {
            const version = new URL(tag.content, document.baseURI).searchParams.get('v');
            if (version) return version;
        } catch { /* Ignore a malformed preview URL. */ }
    }
    return String(Date.now());
})();

function versionedShareURL(href) {
    const url = new URL(href, window.location.origin);
    url.searchParams.set('v', socialVersion);
    return url;
}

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

        card.querySelectorAll('img').forEach(img => img.remove());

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
// Replace your existing tableTooltips function and keep its existing call.
async function tableTooltips() {
    function init() {
        if (document.getElementById("floating-header-tooltip")) return;
        const tooltip = document.createElement("div");
        tooltip.id = "floating-header-tooltip";
        tooltip.setAttribute("role", "tooltip");
        Object.assign(tooltip.style, {display: "none", pointerEvents: "none", position: "fixed"});
        document.body.appendChild(tooltip);
        let active = null;

        function positionTooltip() {
            if (!active) return;
            const rect = active.getBoundingClientRect();
            const width = tooltip.offsetWidth;
            const height = tooltip.offsetHeight;
            const margin = 12;
            const left = Math.max(margin, Math.min(
                rect.left + (rect.width - width) / 2,
                window.innerWidth - width - margin
            ));
            let top = rect.bottom + 10;
            if (top + height > window.innerHeight - margin) {
                top = rect.top - height - 10;
            }
            tooltip.style.left = left + "px";
            tooltip.style.top = Math.max(margin, top) + "px";
        }

        function show(element) {
            active = element;
            tooltip.textContent = element.dataset.tooltip;
            tooltip.style.display = "block";
            positionTooltip();
        }

        function hide(element) {
            if (active !== element) return;
            active = null;
            tooltip.style.display = "none";
        }

        const selector = ".tooltip";
        document.querySelectorAll(selector).forEach(element => {
            element.addEventListener("mouseenter", () => show(element));
            element.addEventListener("mouseleave", () => hide(element));
            element.addEventListener("focus", () => show(element));
            element.addEventListener("blur", () => hide(element));
            if (element.matches(".header-help")) {
                element.addEventListener("click", event => event.stopPropagation());
            }
        });
        document.addEventListener("keydown", event => {
            if (event.key === "Escape") hide(active);
        });
        window.addEventListener("scroll", positionTooltip, true);
        window.addEventListener("resize", positionTooltip);
    }
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init, {once: true});
    } else {
        init();
    }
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
            const url = versionedShareURL(data.shareUrl);
            const trend = data.shareTrend === '' ? 'Unavailable'
                : Number(data.shareTrend) < 0 ? `▲ ${Math.abs(Number(data.shareTrend))}`
                : Number(data.shareTrend) > 0 ? `▼ ${Number(data.shareTrend)}` : '—';
            const post = `🏈 ${data.shareName} · ${data.shareSchool} · ${data.sharePosition}\n\n2027 NFL Draft Consensus\nOverall: #${data.shareRank}\nPosition: ${data.sharePosition}${data.sharePosRank}\n14-day trend: ${trend}\n`;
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


// Share the rankings currently displayed on this page.
function boardSharing() {
    const controls = document.querySelector('#board .controls');
    if (!controls) return;

    // Other ranking pages can use the same control without separate markup.
    let button = controls.querySelector('.board-share-button');
    if (!button) {
        button = document.createElement('button');
        button.type = 'button';
        button.className = 'board-share-button';
        button.title = 'Share rankings';
        button.setAttribute('aria-label', 'Share rankings');
        button.setAttribute('aria-expanded', 'false');
        button.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
            <path d="M8.7 10.5 15.3 6.5 M8.7 13.5 15.3 17.5"/></svg>`;
        controls.appendChild(button);
    }

    const menu = document.createElement('div');
    menu.className = 'player-share-menu board-share-menu';
    menu.hidden = true;
    menu.setAttribute('aria-label', 'Share rankings');
    const choices = [
        ['top', 'x', 'Share prospects on X'],
        ['risers', 'x', 'Share risers on X'],
        ['fallers', 'x', 'Share fallers on X'],
        ['top', 'bluesky', 'Share prospects on Bluesky'],
        ['risers', 'bluesky', 'Share risers on Bluesky'],
        ['fallers', 'bluesky', 'Share fallers on Bluesky']
    ];
    const platformIcons = {
        x: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3l-4.9-7.4L5.5 22H2.3l7.3-8.4L1.8 2h6.5l4.4 6.7L18.9 2zm-1.1 18h1.7L7.4 3.9H5.5L17.8 20z"/></svg>`,
        bluesky: `<svg viewBox="0 0 600 530" aria-hidden="true"><path fill="currentColor" d="M135.7 44.1C202.2 93.9 273.5 194.8 300 249.6c26.5-54.8 97.8-155.7 164.3-205.5C512.3 8.2 590-19.6 590 69.1c0 17.7-10.2 148.4-16.2 169.7-20.8 74.1-96.6 93-164 81.5 117.8 20.1 147.8 86.4 83.1 152.7-122.9 126-176.6-31.6-190.4-71.9-2.5-7.4-3.7-10.8-2.5-7.9-1.2-2.9-0.1.5-2.6 7.9-13.8 40.3-67.5 197.9-190.4 71.9-64.7-66.3-34.7-132.6 83.1-152.7-67.4 11.5-143.2-7.4-164-81.5C20.2 217.5 10 86.8 10 69.1 10-19.6 87.7 8.2 135.7 44.1z"/></svg>`
    };
    choices.forEach(([kind, platform, label]) => {
        const link = document.createElement('a');
        link.className = 'player-share-option';
        link.dataset.kind = kind;
        link.dataset.platform = platform;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.innerHTML = platformIcons[platform];
        const text = document.createElement('span');
        text.textContent = label;
        link.appendChild(text);
        menu.appendChild(link);
    });
    document.body.appendChild(menu);

    function visible(element) {
        return !element.hidden && element.getClientRects().length > 0 &&
            getComputedStyle(element).visibility !== 'hidden';
    }

    function currentRows() {
        const mobile = Array.from(document.querySelectorAll('#mobileList > .player-row')).filter(visible);
        const rows = mobile.length ? mobile :
            Array.from(document.querySelectorAll('#boardBody > .player-row')).filter(visible);
        return rows.map(row => {
            const data = row.querySelector('.player-share-button')?.dataset;
            if (!data || !data.shareName) return null;
            const raw = data.shareTrend;
            const trend = raw == null || raw.trim() === '' ? NaN : Number(raw);
            const rank = Number(data.shareRank);
            return { name: data.shareName, pos: data.sharePosition || '', rank, trend };
        }).filter(Boolean);
    }

    // X weights URLs as 23 characters. Count other characters conservatively.
    function postWeight(text) {
        return Array.from(text).reduce((total, char) =>
            total + (char.codePointAt(0) > 0x10ff ? 2 : 1), 0);
    }

    function pageScope() {
        const path = window.location.pathname;

        console.log(path);

        if (path.startsWith('/schools/')) {
            return document.querySelector('#schoolSelector option:checked')
                ?.textContent.trim() || '';
        }

        if (path.startsWith('/positions/')) {
            const match = path.match(/\/\d{4}-(.+)-rankings(?:\.html)?\/?$/i);
            if (!match) return '';

            const words = decodeURIComponent(match[1]).split('-');
            const last = words.length - 1;

            // Pluralize the final word.
            if (/man$/i.test(words[last])) {
                words[last] = words[last].replace(/man$/i, 'men');
            } else if (/[^aeiou]y$/i.test(words[last])) {
                words[last] = words[last].replace(/y$/i, 'ies');
            } else if (/(s|x|z|ch|sh)$/i.test(words[last])) {
                words[last] += 'es';
            } else {
                words[last] += 's';
            }

            return words
                .map(word => word.charAt(0).toUpperCase() + word.slice(1))
                .join(' ');
        }

        return 'Overall';
    }

    function makePost(kind, platform) {
        let rows = currentRows();
        if (kind !== 'top') {
            const inTop200 = row => {
                if (!Number.isFinite(row.rank) || row.rank < 1 || !Number.isFinite(row.trend)) return false;
                const previousRank = row.rank - row.trend;
                return row.rank <= 200 || (previousRank >= 1 && previousRank <= 200);
            };

            rows = rows.filter(row => inTop200(row) &&
                (kind === 'risers' ? row.trend < 0 : row.trend > 0));

            rows.sort((a, b) => kind === 'risers'
                ? a.trend - b.trend
                : b.trend - a.trend);
        }

        rows = rows.slice(0, 10);
        if (!rows.length) return null;

        const path = window.location.pathname;
        const isSchool = path.startsWith('/schools/');
        const isPosition = path.startsWith('/positions/');
        const scope = pageScope() || 'Rankings'

        const title = kind === 'top'
            ? `Highest Ranking Prospects · ${scope}`
            : `Top ${kind === 'risers' ? 'Risers' : 'Fallers'}${scope !== 'Overall' ? ' · ' + scope : ''}`;

        const heading = `🏈 2027 NFL Draft\n\n${title}`;
        const url = versionedShareURL('https://bigboard.cc' + path).href;
        const limit = platform === 'x' ? 280 : 300;

        // Include positions only on the overall rankings page.
        const format = includePosition => rows.map((row, index) => {
            const position = includePosition && row.pos ? ` · ${row.pos}` : '';
            const movement = kind === 'top' ? ''
                : ` (${kind === 'risers' ? '+' : '-'}${Math.abs(row.trend)})`;

            return `${index + 1}. ${row.name}${position}${movement}`;
        }).join('\n');

        const fits = body =>
            platform === 'x'
                ? postWeight(`${heading}\n\n${body}\n\n`) + 23 <= limit
                : Array.from(`${heading}\n\n${body}\n\n${url}`).length <= limit;

        let body = format(!isSchool && !isPosition);

        // Preserve the numbered layout when the post exceeds the limit.
        if (!fits(body)) body = format(false);

        while (!fits(body) && rows.length > 1) {
            rows.pop();
            body = format(false);
        }

        return `${heading}\n\n${body}\n\n${url}`;
    }

    function close(returnFocus = false) {
        if (menu.hidden) return;
        menu.hidden = true;
        button.setAttribute('aria-expanded', 'false');
        if (returnFocus) button.focus();
    }

    button.addEventListener('click', () => {
        if (!menu.hidden) { close(); return; }
        menu.querySelectorAll('a').forEach(link => {
            const platform = link.dataset.platform;
            const post = makePost(link.dataset.kind, platform);
            if (!post) {
                link.removeAttribute('href');
                link.setAttribute('aria-disabled', 'true');
                return;
            }
            link.removeAttribute('aria-disabled');
            const intent = new URL(platform === 'x'
                ? 'https://twitter.com/intent/tweet' : 'https://bsky.app/intent/compose');
            intent.searchParams.set('text', post);
            link.href = intent.href;
        });
        menu.hidden = false;
        button.setAttribute('aria-expanded', 'true');
        const rect = button.getBoundingClientRect();
        menu.style.left = `${Math.max(8, Math.min(rect.right - menu.offsetWidth, window.innerWidth - menu.offsetWidth - 8))}px`;
        menu.style.top = `${rect.bottom + menu.offsetHeight + 8 <= window.innerHeight
            ? rect.bottom + 4 : Math.max(8, rect.top - menu.offsetHeight - 4)}px`;
        menu.querySelector('a[href]')?.focus();
    });
    menu.addEventListener('click', event => {
        const link = event.target.closest('a');
        if (!link) return;
        if (!link.hasAttribute('href')) { event.preventDefault(); return; }
        close(true);
    });
    document.addEventListener('click', event => {
        if (!button.contains(event.target) && !menu.contains(event.target)) close();
    });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape') close(true);
    });
    window.addEventListener('scroll', () => close(), true);
    window.addEventListener('resize', () => close());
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
boardSharing();