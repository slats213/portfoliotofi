document.addEventListener('DOMContentLoaded', async () => {
  const cfg = window.PORTFOLIO_CONFIG || {};
  const configured = cfg.supabaseUrl && cfg.supabaseAnonKey &&
    !cfg.supabaseUrl.includes('YOUR_') &&
    !cfg.supabaseAnonKey.includes('YOUR_');

  const client = configured && window.supabase
    ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey)
    : null;

  const BUCKET = 'portfolio-media';
  const OWNER_UID = 'f27d497d-2c98-4df6-8961-e0b27b90c9dd';

  const sections = [
    [1, 'I', 'Обо мне'],
    [2, 'II', 'Графический и визуальный дизайн'],
    [3, 'III', 'Цифровой и интерактивный дизайн'],
    [4, 'IV', 'Анимация, видео и компьютерная графика'],
    [5, 'V', 'Дизайн игр и развлечений'],
    [6, 'VI', 'Дизайн пространств и среды'],
    [7, 'VII', 'Архитектура и городская среда'],
    [8, 'VIII', 'Промышленный и предметный дизайн'],
    [9, 'IX', 'Транспортный дизайн'],
    [10, 'X', 'Мода, одежда и текстиль'],
    [11, 'XI', 'События и сценические проекты'],
    [12, 'XII', 'Специализированный и социальный дизайн'],
    [13, 'XIII', 'Выездные мероприятия'],
    [14, 'XIV', 'Книжно-журнальная продукция'],
    [15, 'XV', 'Репетиторство и конспекты (с 5 по 11 класс)']
  ];

  let items = [];
  let currentId = 1;
  let session = null;
  let busy = false;

  const $ = id => document.getElementById(id);

  const el = (tag, cls, txt) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt !== undefined) n.textContent = txt;
    return n;
  };

  const grid = $('sectionsGrid');
  const select = $('uploadSectionSelect');
  const authBtn = $('authBtn');
  const upTop = $('uploadTopBtn');
  const addMat = $('addMaterialBtn');
  const heroBtn = $('heroActionBtn');

  function toast(msg, error = false) {
    const t = $('toast');
    if (!t) {
      console[error ? 'error' : 'log'](msg);
      return;
    }
    t.textContent = msg;
    t.classList.toggle('error', error);
    t.classList.add('show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => t.classList.remove('show'), 4200);
  }

  const openM = id => $(id).classList.add('open');
  const closeM = id => $(id).classList.remove('open');

  document.querySelectorAll('[data-close]').forEach(b => {
    b.addEventListener('click', () => closeM(b.dataset.close));
  });

  document.querySelectorAll('.modal-overlay').forEach(m => {
    m.addEventListener('click', e => {
      if (e.target === m) m.classList.remove('open');
    });
  });

  function owner() {
    return session?.user?.id === OWNER_UID;
  }

  function updateAuthUI() {
    $('userStatus').textContent = owner() ? 'Режим автора' : '';
    authBtn.querySelector('span').textContent = owner() ? 'Выйти' : 'Вход автора';
    upTop.style.display = owner() ? 'inline-flex' : 'none';
    addMat.style.display = owner() ? 'inline-flex' : 'none';
    heroBtn.querySelector('span').textContent = owner()
      ? '• Добавить работу'
      : '• Смотреть 15 разделов';
  }

  function renderGrid() {
    grid.innerHTML = '';
    select.innerHTML = '';

    sections.forEach(([id, roman, title]) => {
      const card = el('button', 'dir-card' + (id === currentId ? ' active' : ''));
      card.type = 'button';
      card.dataset.id = id;

      // Supabase может вернуть section_id как число или как строку.
      const count = items.filter(x => Number(x.section_id) === id).length;

      card.append(
        el('div', 'dir-roman', '† ' + roman + ' †'),
        el('div', 'dir-title', title),
        el('div', 'dir-status', count ? '• Материалов: ' + count : '• Открыть раздел')
      );

      card.addEventListener('click', () => {
        switchSection(id);
        $('archive').scrollIntoView({ behavior: 'smooth' });
      });

      grid.append(card);

      const opt = el('option', '', id + '. ' + title);
      opt.value = id;
      select.append(opt);
    });
  }

  function mediaUrls(item) {
    let value = item.media_urls;

    // На случай, если поле пришло строкой JSON, а не готовым массивом.
    if (typeof value === 'string') {
      try {
        value = JSON.parse(value);
      } catch {
        value = value ? [value] : [];
      }
    }

    if (Array.isArray(value) && value.length) {
      return value.filter(url => typeof url === 'string' && url.trim());
    }

    if (item.url && typeof item.url === 'string') {
      return [item.url];
    }

    return [];
  }

  function switchSection(id) {
    currentId = Number(id);

    const sec = sections.find(s => s[0] === currentId);
    if (!sec) return;

    $('activeSectionTitle').textContent = sec[1] + '. ' + sec[2];
    select.value = String(currentId);

    document.querySelectorAll('.dir-card').forEach(c => {
      c.classList.toggle('active', Number(c.dataset.id) === currentId);
    });

    const box = $('sectionContent');
    box.innerHTML = '';

    // Важно: сравниваем числа, чтобы записи с section_id "2" тоже отображались.
    const list = items
      .filter(x => Number(x.section_id) === currentId)
      .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));

    if (!list.length) {
      if (currentId === 1) {
        const about = el('div', 'about-detail-card');
        about.append(
          el('h3', '', 'Обо мне и моих проектах'),
          el('p', '', 'Дизайнер широкого профиля, создатель визуальных и сценических проектов, а также репетитор для учеников 5–11 классов.')
        );
        box.append(about);
      } else {
        box.append(el('p', 'empty-msg', 'В этом разделе архива пока нет материалов.'));
      }
      return;
    }

    if (currentId === 1 && list.length === 1 && list[0].type === 'about') {
      const about = el('div', 'about-detail-card');
      about.append(
        el('h3', '', list[0].title),
        el('p', '', list[0].description || list[0].desc || '')
      );
      box.append(about);
      return;
    }

    const wrap = el('div', 'portfolio-grid');

    list.forEach(item => {
      const card = el('article', 'portfolio-card');
      const urls = mediaUrls(item);

      if (item.type === 'image' && urls.length) {
        const media = el('div', 'card-media media-gallery');

        urls.forEach(url => {
          const img = el('img');
          img.src = url;
          img.alt = item.title || 'Изображение';
          img.loading = 'lazy';

          img.addEventListener('error', () => {
            console.error('Не удалось загрузить изображение:', url);
            img.alt = 'Не удалось загрузить изображение';
            img.classList.add('image-load-error');
          });

          img.addEventListener('click', () => {
            window.open(url, '_blank', 'noopener');
          });

          media.append(img);
        });

        card.append(media);
      } else if (item.type === 'video' && urls.length) {
        const media = el('div', 'card-media');
        const v = el('video');
        v.src = urls[0];
        v.controls = true;
        v.playsInline = true;
        media.append(v);
        card.append(media);
      }

      const body = el('div', 'card-body');
      body.append(
        el('h3', '', item.title || 'Без названия'),
        el('p', '', item.description || item.desc || '')
      );

      if (item.type === 'doc' && item.external_url) {
        const a = el('a', 'card-link', 'Открыть материал →');
        a.href = item.external_url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        body.append(a);
      }

      const date = item.created_at
        ? new Date(item.created_at).toLocaleDateString('ru-RU')
        : '';

      if (date) body.append(el('small', 'item-date', date));

      if (owner()) {
        const actions = el('div', 'card-actions');

        const edit = el('button', 'card-edit-btn', '✎ Изменить');
        edit.type = 'button';
        edit.addEventListener('click', () => editItem(item));

        const del = el('button', 'card-delete-btn', '✕ Удалить');
        del.type = 'button';
        del.addEventListener('click', () => deleteItem(item));

        actions.append(edit, del);
        body.append(actions);
      }

      card.append(body);
      wrap.append(card);
    });

    box.append(wrap);
  }

  async function loadItems() {
    if (!client) {
      items = [];
      renderGrid();
      switchSection(currentId);
      return;
    }

    const { data, error } = await client
      .from('portfolio_items')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Ошибка загрузки публикаций:', error);
      toast('Не удалось загрузить публикации: ' + error.message, true);
      items = [];
    } else {
      items = data || [];
      console.log('Загружено публикаций:', items.length, items);
    }

    renderGrid();
    switchSection(currentId);
  }

  function setBusy(v) {
    busy = v;
    $('publishBtn').disabled = v;
    $('publishBtn').querySelector('span').textContent = v
      ? 'Сохранение...'
      : ($('editingId').value ? 'Сохранить изменения' : 'Опубликовать');
  }

  function editItem(item) {
    $('editingId').value = item.id;
    $('uploadModalTitle').textContent = 'Редактировать публикацию';
    $('uploadSectionSelect').value = item.section_id;
    $('itemTitle').value = item.title;
    $('itemType').value = item.type;
    $('itemUrl').value = item.external_url || '';
    $('itemDesc').value = item.description || '';
    $('itemFile').value = '';
    $('existingMediaHint').hidden = false;
    setBusy(false);
    openM('uploadModal');
  }

  function resetUpload() {
    $('uploadForm').reset();
    $('editingId').value = '';
    $('uploadModalTitle').textContent = 'Новая публикация';
    $('existingMediaHint').hidden = true;
    setBusy(false);
  }

  async function uploadFiles(files) {
    const urls = [];

    for (const file of files) {
      if (file.size > 8 * 1024 * 1024) {
        throw new Error('Файл «' + file.name + '» больше 8 МБ. Уменьшите его размер.');
      }

      if (!file.type.startsWith('image/')) {
        throw new Error('Разрешены только изображения.');
      }

      const ext = (file.name.split('.').pop() || 'jpg')
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '');

      const path = session.user.id + '/' + crypto.randomUUID() + '.' + ext;

      const { error } = await client.storage
        .from(BUCKET)
        .upload(path, file, {
          cacheControl: '3600',
          upsert: false,
          contentType: file.type
        });

      if (error) throw error;

      const { data } = client.storage.from(BUCKET).getPublicUrl(path);
      urls.push(data.publicUrl);
    }

    return urls;
  }

  async function removeStoredFiles(urls) {
    for (const url of urls) {
      try {
        const marker = '/storage/v1/object/public/' + BUCKET + '/';
        const i = url.indexOf(marker);

        if (i >= 0) {
          const path = decodeURIComponent(url.slice(i + marker.length));
          await client.storage.from(BUCKET).remove([path]);
        }
      } catch (e) {
        console.warn('Could not remove media', e);
      }
    }
  }

  $('uploadForm').addEventListener('submit', async e => {
    e.preventDefault();

    if (!owner() || busy) return;

    if (!client) {
      toast('Сначала настройте Supabase в config.js.', true);
      return;
    }

    const id = $('editingId').value;
    const old = items.find(x => x.id === id);
    const type = $('itemType').value;
    const files = [...$('itemFile').files];
    const external = $('itemUrl').value.trim();

    if (type === 'image' && !files.length && !external && !old) {
      toast('Выберите фотографии или укажите ссылку.', true);
      return;
    }

    if (type !== 'image' && files.length) {
      toast('Файловая загрузка сейчас предусмотрена для изображений. Для видео и документов вставьте внешнюю ссылку.', true);
      return;
    }

    setBusy(true);
    let uploaded = [];

    try {
      if (files.length) uploaded = await uploadFiles(files);

      let urls = uploaded.length ? uploaded : (old ? mediaUrls(old) : []);

      if (type === 'image' && external && !urls.length) urls = [external];
      if (type === 'video' && external) urls = [external];

      const payload = {
        section_id: Number(select.value),
        title: $('itemTitle').value.trim(),
        description: $('itemDesc').value.trim(),
        type,
        media_urls: urls,
        external_url: external || null
      };

      let result;

      if (id) {
        result = await client
          .from('portfolio_items')
          .update(payload)
          .eq('id', id)
          .select()
          .single();
      } else {
        result = await client
          .from('portfolio_items')
          .insert(payload)
          .select()
          .single();
      }

      if (result.error) throw result.error;

      if (id && uploaded.length) {
        await removeStoredFiles(mediaUrls(old));
      }

      toast(id ? 'Публикация обновлена.' : 'Публикация опубликована.');
      resetUpload();
      closeM('uploadModal');
      await loadItems();

    } catch (err) {
      console.error('Ошибка сохранения публикации:', err);

      if (uploaded.length) {
        await removeStoredFiles(uploaded);
      }

      toast('Ошибка сохранения: ' + (err.message || 'неизвестная ошибка'), true);

    } finally {
      setBusy(false);
    }
  });

  async function deleteItem(item) {
    if (!owner() || !confirm('Удалить публикацию «' + item.title + '»?')) return;

    const { error } = await client
      .from('portfolio_items')
      .delete()
      .eq('id', item.id);

    if (error) {
      toast('Не удалось удалить: ' + error.message, true);
      return;
    }

    await removeStoredFiles(mediaUrls(item));
    toast('Публикация удалена.');
    await loadItems();
  }

  authBtn.addEventListener('click', async () => {
    if (owner()) {
      const { error } = await client.auth.signOut();

      if (error) toast(error.message, true);

      session = null;
      updateAuthUI();
      toast('Вы вышли из режима автора.');
    } else {
      openM('authModal');
    }
  });

  $('authForm').addEventListener('submit', async e => {
    e.preventDefault();

    if (!client) {
      toast('Сначала заполните URL и anon key Supabase в config.js.', true);
      return;
    }

    const email = $('emailInput').value.trim();
    const password = $('passInput').value;

    const { data, error } = await client.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      toast('Не удалось войти: ' + error.message, true);
      return;
    }

    if (data.user?.id !== OWNER_UID) {
      await client.auth.signOut();
      session = null;
      updateAuthUI();
      toast('Доступ запрещён: эта учётная запись не является владельцем сайта.', true);
      return;
    }

    session = data.session;
    e.target.reset();
    closeM('authModal');
    updateAuthUI();
    toast('Вход выполнен.');
    await loadItems();
  });

  heroBtn.addEventListener('click', () => {
    if (owner()) {
      resetUpload();
      openM('uploadModal');
    } else {
      $('sections').scrollIntoView({ behavior: 'smooth' });
    }
  });

  upTop.addEventListener('click', () => {
    if (owner()) {
      resetUpload();
      openM('uploadModal');
    }
  });

  addMat.addEventListener('click', () => {
    if (owner()) {
      resetUpload();
      openM('uploadModal');
    }
  });

  $('itemType').addEventListener('change', () => {
    const image = $('itemType').value === 'image';
    $('itemFile').accept = 'image/jpeg,image/png,image/webp,image/gif,image/avif';
    $('itemFile').multiple = image;
  });

  if (!client) {
    $('accessBadge').textContent = '† Требуется подключение Supabase †';
    toast('Перед публикацией добавьте данные проекта Supabase в config.js.', true);
    updateAuthUI();
    renderGrid();
    switchSection(1);
    return;
  }

  const { data: { session: current } } = await client.auth.getSession();

  session = current?.user?.id === OWNER_UID ? current : null;

  if (current && !session) {
    await client.auth.signOut();
  }

  client.auth.onAuthStateChange((_event, newSession) => {
    session = newSession?.user?.id === OWNER_UID ? newSession : null;
    updateAuthUI();
    renderGrid();
    switchSection(currentId);
  });

  updateAuthUI();
  await loadItems();
});
