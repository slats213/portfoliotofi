document.addEventListener('DOMContentLoaded', () => {
    const OWNER_EMAIL = "Toifetunnesadina@gmail.com";
    const OWNER_PASS = "10299219zM";

    const sections = [
        [1, "I", "Обо мне"],
        [2, "II", "Графический и визуальный дизайн"],
        [3, "III", "Цифровой и интерактивный дизайн"],
        [4, "IV", "Анимация, видео и компьютерная графика"],
        [5, "V", "Дизайн игр и развлечений"],
        [6, "VI", "Дизайн пространств и среды"],
        [7, "VII", "Архитектура и городская среда"],
        [8, "VIII", "Промышленный и предметный дизайн"],
        [9, "IX", "Транспортный дизайн"],
        [10, "X", "Мода, одежда и текстиль"],
        [11, "XI", "События и сценические проекты"],
        [12, "XII", "Специализированный и социальный дизайн"],
        [13, "XIII", "Выездные мероприятия"],
        [14, "XIV", "Книжно-журнальная продукция"],
        [15, "XV", "Репетиторство и конспекты (с 5 по 11 класс)"]
    ];

    let data = JSON.parse(localStorage.getItem('myPortfolioData') || '{}');
    if (!data['1'] || !data['1'].length) {
        data['1'] = [{
            type: 'about',
            title: 'Обо мне и моих проектах',
            desc: 'Дизайнер широкого профиля, создатель визуальных и сценических проектов, а также репетитор для учеников 5–11 классов.'
        }];
    }

    let currentId = 1;
    let isOwner = localStorage.getItem('isPortfolioOwner') === 'true';

    const el = (tag, cls, txt) => {
        const node = document.createElement(tag);
        if (cls) node.className = cls;
        if (txt) node.textContent = txt;
        return node;
    };

    const grid = document.getElementById('sectionsGrid');
    const select = document.getElementById('uploadSectionSelect');
    const authBtn = document.getElementById('authBtn');
    const upTop = document.getElementById('uploadTopBtn');
    const addMat = document.getElementById('addMaterialBtn');
    const heroBtn = document.getElementById('heroActionBtn');
    const badge = document.getElementById('accessBadge');

    function renderGrid() {
        grid.innerHTML = '';
        select.innerHTML = '';
        sections.forEach(([id, roman, title]) => {
            const card = el('button', 'dir-card' + (id === currentId ? ' active' : ''));
            card.type = 'button';
            card.dataset.id = id;
            const cnt = (data[id] || []).length;
            card.append(
                el('div', 'dir-roman', '† ' + roman + ' †'),
                el('div', 'dir-title', title),
                el('div', 'dir-status', cnt ? '• Материалов: ' + cnt : '• Открыть раздел')
            );
            card.onclick = () => {
                switchSection(id);
                document.getElementById('archive').scrollIntoView({ behavior: 'smooth' });
            };
            grid.appendChild(card);

            const opt = el('option', '', id + '. ' + title);
            opt.value = id;
            select.appendChild(opt);
        });
    }

    function switchSection(id) {
        currentId = id;
        const sec = sections.find(s => s[0] === id);
        document.querySelectorAll('.dir-card').forEach(c => c.classList.toggle('active', +c.dataset.id === id));
        document.getElementById('activeSectionTitle').textContent = sec[1] + '. ' + sec[2];
        select.value = id;

        const box = document.getElementById('sectionContent');
        box.innerHTML = '';
        const items = data[id] || [];

        if (!items.length) {
            box.appendChild(el('p', 'empty-msg', 'В этом разделе архива пока нет материалов.'));
            return;
        }

        if (id === 1 && items[0].type === 'about') {
            const about = el('div', 'about-detail-card');
            about.append(el('h3', '', items[0].title), el('p', '', items[0].desc));
            box.appendChild(about);
            return;
        }

        const wrap = el('div', 'portfolio-grid');
        items.forEach((item, idx) => {
            const card = el('article', 'portfolio-card');
            if (item.url && (item.type === 'video' || item.type === 'image')) {
                const media = el('div', 'card-media');
                const m = document.createElement(item.type === 'video' ? 'video' : 'img');
                m.src = item.url;
                if (item.type === 'video') { m.controls = true; m.playsInline = true; }
                else { m.alt = item.title; }
                media.appendChild(m);
                card.appendChild(media);
            }
            const body = el('div', 'card-body');
            body.append(el('h3', '', item.title), el('p', '', item.desc));
            if (item.url && item.type === 'doc') {
                const a = el('a', 'card-link', 'Открыть материал →');
                a.href = item.url; a.target = '_blank'; a.rel = 'noopener';
                body.appendChild(a);
            }
            if (isOwner) {
                const del = el('button', 'card-delete-btn', '✕ Удалить');
                del.type = 'button';
                del.onclick = () => {
                    data[id].splice(idx, 1);
                    localStorage.setItem('myPortfolioData', JSON.stringify(data));
                    renderGrid();
                    switchSection(id);
                };
                body.appendChild(del);
            }
            card.appendChild(body);
            wrap.appendChild(card);
        });
        box.appendChild(wrap);
    }

    const openM = id => document.getElementById(id).classList.add('open');
    const closeM = id => document.getElementById(id).classList.remove('open');

    function updateUI() {
        document.getElementById('userStatus').textContent = isOwner ? 'Режим автора' : '';
        authBtn.querySelector('span').textContent = isOwner ? 'Выйти' : 'Вход для автора';
        heroBtn.querySelector('span').textContent = isOwner ? '• Добавить работу' : '• Смотреть 15 разделов';
        upTop.style.display = isOwner ? 'inline-flex' : 'none';
        addMat.style.display = isOwner ? 'inline-flex' : 'none';
        badge.textContent = isOwner ? '† Режим редактирования автора †' : '† Все 15 разделов открыты для просмотра †';
        badge.classList.add('unlocked');
        renderGrid();
        switchSection(currentId);
    }

    authBtn.onclick = () => {
        if (isOwner) {
            localStorage.removeItem('isPortfolioOwner');
            isOwner = false;
            updateUI();
        } else openM('authModal');
    };

    heroBtn.onclick = () => isOwner ? openM('uploadModal') : document.getElementById('sections').scrollIntoView({ behavior: 'smooth' });
    upTop.onclick = () => isOwner && openM('uploadModal');
    addMat.onclick = () => isOwner && openM('uploadModal');
    document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => closeM(b.dataset.close));

    document.getElementById('authForm').onsubmit = e => {
        e.preventDefault();
        const em = document.getElementById('emailInput').value.trim().toLowerCase();
        const pw = document.getElementById('passInput').value;
        if (em === OWNER_EMAIL.toLowerCase() && pw === OWNER_PASS) {
            isOwner = true;
            localStorage.setItem('isPortfolioOwner', 'true');
            e.target.reset();
            updateUI();
            closeM('authModal');
        } else alert('Неверная почта или пароль автора.');
    };

    function saveItem(secId, item, form) {
        if (!data[secId]) data[secId] = [];
        data[secId].push(item);
        try { localStorage.setItem('myPortfolioData', JSON.stringify(data)); }
        catch (err) { alert('Файл слишком большой для памяти браузера. Используйте ссылку на облако.'); }
        form.reset();
        closeM('uploadModal');
        renderGrid();
        switchSection(secId);
    }

    document.getElementById('uploadForm').onsubmit = e => {
        e.preventDefault();
        if (!isOwner) return;
        const secId = +select.value;
        const title = document.getElementById('itemTitle').value.trim();
        const type = document.getElementById('itemType').value;
        const url = document.getElementById('itemUrl').value.trim();
        const file = document.getElementById('itemFile').files[0];
        const desc = document.getElementById('itemDesc').value.trim();

        if (!url && file) {
            const reader = new FileReader();
            reader.onload = ev => saveItem(secId, { title, type: 'image', url: ev.target.result, desc }, e.target);
            reader.readAsDataURL(file);
        } else saveItem(secId, { title, type, url, desc }, e.target);
    };

    updateUI();
});
