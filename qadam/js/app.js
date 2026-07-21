let needs = [];
let responses = [];
let activeFilter = 'Все';

const cards = document.querySelector('#cards');
const responsesNode = document.querySelector('#responses');
const responseCount = document.querySelector('#responseCount');
const statNeeds = document.querySelector('#statNeeds');
const statResponses = document.querySelector('#statResponses');
const needModal = document.querySelector('#needModal');
const joinModal = document.querySelector('#joinModal');
const joinNeedTitle = document.querySelector('#joinNeedTitle');

function initials(value) {
  return value.split(' ').filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase() || 'Я';
}

function filteredNeeds() {
  return activeFilter === 'Все' ? needs : needs.filter(item => item.category === activeFilter);
}

function renderNeeds() {
  cards.innerHTML = filteredNeeds().map(item => `
    <article class="card">
      <div class="card-top">
        <span class="tag">${item.category}</span>
        <span class="people">${item.people} откл.</span>
      </div>
      <h3>${item.title}</h3>
      <p>${item.description}</p>
      <div class="meta-row"><span>${item.place}</span><span>${item.time}</span></div>
      <div class="card-bottom">
        <div class="avatars"><span class="avatar">${initials(item.title)}</span></div>
        <button class="arrow-link join" type="button" aria-label="Откликнуться на ${item.title}" data-id="${item.id}" data-title="${item.title}">→</button>
      </div>
    </article>
  `).join('');
  statNeeds.textContent = needs.length;
}

function renderResponses() {
  responseCount.textContent = `${responses.length} ${responses.length === 1 ? 'новая' : 'новых'}`;
  statResponses.textContent = responses.length;
  responsesNode.innerHTML = responses.length
    ? responses.map(item => `
      <article class="response">
        <div><strong>${item.name}</strong><span>${item.needTitle}</span></div>
        <p>${item.comment || 'Готов(а) помочь без комментария.'}</p>
        <small>${item.contact}</small>
      </article>
    `).join('')
    : '<div class="empty-state">Пока нет откликов. Нажмите стрелку на любой карточке и пройдите сценарий помощника.</div>';
}

function showLoading() {
  cards.innerHTML = '<div class="empty-state">Загрузка просьб из базы...</div>';
  responsesNode.innerHTML = '<div class="empty-state">Загрузка откликов...</div>';
}

function showLoadError() {
  cards.innerHTML = '<div class="empty-state">Не удалось загрузить данные из базы. Проверьте подключение и ключи в js/supabase-client.js (консоль браузера покажет ошибку).</div>';
}

// --- Загрузка данных из Supabase ---

async function loadNeeds() {
  const { data, error } = await supabaseClient
    .from('needs')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) {
    console.error('Supabase select needs error:', error);
    throw error;
  }
  needs = data;
}

async function loadResponses() {
  const { data, error } = await supabaseClient
    .from('responses')
    .select('*, needs(title)')
    .order('created_at', { ascending: false });
  if (error) {
    console.error('Supabase select responses error:', error);
    throw error;
  }
  responses = data.map(item => ({
    id: item.id,
    needTitle: item.needs ? item.needs.title : 'Просьба удалена',
    name: item.name,
    contact: item.contact,
    comment: item.comment
  }));
}

async function init() {
  showLoading();
  try {
    await Promise.all([loadNeeds(), loadResponses()]);
    renderNeeds();
    renderResponses();
  } catch (err) {
    showLoadError();
  }
}

// --- Модальные окна ---

function openModal(modal) {
  modal.classList.add('show');
}

function closeModals() {
  document.querySelectorAll('.modal.show').forEach(modal => modal.classList.remove('show'));
}

document.querySelectorAll('[data-open-modal="need"]').forEach(button => {
  button.addEventListener('click', () => openModal(needModal));
});

document.querySelectorAll('[data-close-modal]').forEach(button => {
  button.addEventListener('click', closeModals);
});

document.querySelectorAll('.modal').forEach(modal => {
  modal.addEventListener('click', event => {
    if (event.target === modal) closeModals();
  });
});

document.querySelectorAll('.filter').forEach(button => {
  button.addEventListener('click', () => {
    document.querySelector('.filter.active').classList.remove('active');
    button.classList.add('active');
    activeFilter = button.dataset.filter;
    renderNeeds();
  });
});

cards.addEventListener('click', event => {
  const button = event.target.closest('.join');
  if (!button) return;
  joinNeedTitle.value = button.dataset.id;
  document.querySelector('#joinTitle').textContent = `Помочь: ${button.dataset.title}`;
  openModal(joinModal);
});

// --- Формы: запись в Supabase ---

document.querySelector('#needForm').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const submitBtn = form.querySelector('button[type="submit"]');
  const fd = new FormData(form);

  const newNeed = {
    title: fd.get('title').trim(),
    category: fd.get('category'),
    place: fd.get('place').trim(),
    time: fd.get('time').trim(),
    description: 'Новая просьба от соседей. Откликнитесь, если можете закрыть ее в указанное время.',
    people: 0
  };

  submitBtn.disabled = true;
  try {
    const { error } = await supabaseClient.from('needs').insert(newNeed);
    if (error) throw error;
    await loadNeeds();
    renderNeeds();
    closeModals();
    form.reset();
    document.querySelector('#initiatives').scrollIntoView({ behavior: 'smooth' });
  } catch (err) {
    console.error('Supabase insert need error:', err);
    alert('Не получилось сохранить просьбу в базу. Проверьте консоль браузера.');
  } finally {
    submitBtn.disabled = false;
  }
});

document.querySelector('#joinForm').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const submitBtn = form.querySelector('button[type="submit"]');
  const fd = new FormData(form);
  const needId = fd.get('needTitle'); // hidden input хранит id просьбы

  const newResponse = {
    need_id: needId,
    name: fd.get('name').trim(),
    contact: fd.get('contact').trim(),
    comment: fd.get('comment').trim()
  };

  submitBtn.disabled = true;
  try {
    const { error: insertError } = await supabaseClient.from('responses').insert(newResponse);
    if (insertError) throw insertError;

    const need = needs.find(item => item.id === needId);
    if (need) {
      const { error: updateError } = await supabaseClient
        .from('needs')
        .update({ people: need.people + 1 })
        .eq('id', needId);
      if (updateError) throw updateError;
    }

    await Promise.all([loadNeeds(), loadResponses()]);
    renderNeeds();
    renderResponses();
    closeModals();
    form.reset();
    document.querySelector('#inbox').scrollIntoView({ behavior: 'smooth' });
  } catch (err) {
    console.error('Supabase insert response error:', err);
    alert('Не получилось отправить отклик в базу. Проверьте консоль браузера.');
  } finally {
    submitBtn.disabled = false;
  }
});

const range = document.querySelector('#peopleRange');
const count = document.querySelector('#peopleCount');
const result = document.querySelector('#impactNumber');

function updateImpact() {
  const closedNeeds = Number(range.value);
  count.textContent = closedNeeds;
  result.textContent = Math.round(closedNeeds * 3 * 1.5);
}

range.addEventListener('input', updateImpact);
updateImpact();
init();
