// ─── State ──────────────────────────────────────────────────────────
let currentUser = JSON.parse(localStorage.getItem('user') || 'null');
let currentView = '';
let notifInterval = null;
let statusInterval = null;

// ─── Toast ──────────────────────────────────────────────────────────
function toast(msg, type = 'info', duration = 4000) {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => el.remove(), duration);
}

// ─── Router ─────────────────────────────────────────────────────────
function navigate(view) {
  window.location.hash = '#' + view;
}

async function router() {
  const hash = window.location.hash.replace('#', '') || 'dashboard';

  if (!currentUser && hash !== 'login') {
    try {
      currentUser = await API.me();
      localStorage.setItem('user', JSON.stringify(currentUser));
    } catch {
      renderLogin();
      return;
    }
  }

  if (hash === 'login') { renderLogin(); return; }

  switch (hash) {
    case 'dashboard': await renderDashboard(); break;
    case 'schedule':  await renderScheduleManager(); break;
    case 'swaps':     await renderSwaps(); break;
    case 'notifications': await renderNotifications(); break;
    case 'admin':     await renderAdmin(); break;
    default:          await renderDashboard();
  }
}

window.addEventListener('hashchange', router);
window.addEventListener('load', router);

// ─── Layout ─────────────────────────────────────────────────────────
function renderLayout(title, content, activeNav = '') {
  const app = document.getElementById('app');
  const isAdmin = currentUser?.is_admin;

  app.innerHTML = `
    <div class="min-h-screen bg-gray-50">
      <!-- Navbar -->
      <nav class="bg-blue-800 text-white shadow-lg sticky top-0 z-50">
        <div class="max-w-6xl mx-auto px-4">
          <div class="flex items-center justify-between h-16">
            <div class="flex items-center gap-3">
              <div class="bg-white rounded-lg p-1.5">
                <svg class="w-6 h-6 text-blue-800" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                    d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
                </svg>
              </div>
              <span class="font-bold text-lg">VOA Suporte</span>
              <span class="text-blue-300 text-sm hidden sm:block">08:30 - 23:30</span>
            </div>
            <div class="flex items-center gap-1 sm:gap-4">
              <a href="#dashboard" class="nav-link px-2 sm:px-3 py-2 rounded text-sm font-medium
                ${activeNav === 'dashboard' ? 'bg-blue-700' : 'hover:bg-blue-700'}">
                <span class="hidden sm:inline">Dashboard</span>
                <svg class="w-5 h-5 sm:hidden" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/>
                </svg>
              </a>
              <a href="#schedule" class="nav-link px-2 sm:px-3 py-2 rounded text-sm font-medium
                ${activeNav === 'schedule' ? 'bg-blue-700' : 'hover:bg-blue-700'}">
                <span class="hidden sm:inline">Agenda</span>
                <svg class="w-5 h-5 sm:hidden" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                    d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
                </svg>
              </a>
              <a href="#swaps" class="nav-link px-2 sm:px-3 py-2 rounded text-sm font-medium
                ${activeNav === 'swaps' ? 'bg-blue-700' : 'hover:bg-blue-700'}">
                <span class="hidden sm:inline">Trocas</span>
                <svg class="w-5 h-5 sm:hidden" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"/>
                </svg>
              </a>
              <div class="relative">
                <a href="#notifications" class="nav-link px-2 sm:px-3 py-2 rounded text-sm font-medium
                  ${activeNav === 'notifications' ? 'bg-blue-700' : 'hover:bg-blue-700'}">
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                      d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/>
                  </svg>
                </a>
                <span id="notif-badge" class="notif-badge hidden">0</span>
              </div>
              ${isAdmin ? `
              <a href="#admin" class="nav-link px-2 sm:px-3 py-2 rounded text-sm font-medium
                ${activeNav === 'admin' ? 'bg-blue-700' : 'hover:bg-blue-700'}">
                <span class="hidden sm:inline">Admin</span>
                <svg class="w-5 h-5 sm:hidden" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                    d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/>
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                </svg>
              </a>` : ''}
              <div class="flex items-center gap-2 ml-2 pl-2 border-l border-blue-600">
                <span class="text-sm text-blue-200 hidden sm:block">${currentUser?.name?.split(' ')[0]}</span>
                <button onclick="handleLogout()" class="text-blue-300 hover:text-white text-xs underline">Sair</button>
              </div>
            </div>
          </div>
        </div>
      </nav>

      <!-- Main Content -->
      <main class="max-w-6xl mx-auto px-4 py-6">
        ${content}
      </main>
    </div>
  `;

  updateNotifBadge();
}

async function updateNotifBadge() {
  try {
    const { count } = await API.getUnreadCount();
    const badge = document.getElementById('notif-badge');
    if (badge) {
      if (count > 0) {
        badge.textContent = count > 9 ? '9+' : count;
        badge.classList.remove('hidden');
      } else {
        badge.classList.add('hidden');
      }
    }
  } catch {}
}

// ─── Login ──────────────────────────────────────────────────────────
function renderLogin() {
  clearIntervals();
  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="min-h-screen bg-gradient-to-br from-blue-900 to-blue-700 flex items-center justify-center p-4">
      <div class="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8">
        <div class="text-center mb-8">
          <div class="bg-blue-800 rounded-2xl p-4 inline-block mb-4">
            <svg class="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
            </svg>
          </div>
          <h1 class="text-2xl font-bold text-gray-900">VOA Suporte</h1>
          <p class="text-gray-500 text-sm mt-1">Agenda de Plantoes</p>
        </div>
        <form id="login-form" onsubmit="handleLogin(event)">
          <div class="mb-4">
            <label class="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input type="email" id="login-email" required
              class="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
              placeholder="seu@email.com">
          </div>
          <div class="mb-6">
            <label class="block text-sm font-medium text-gray-700 mb-1">Senha</label>
            <input type="password" id="login-password" required
              class="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
              placeholder="••••••">
          </div>
          <button type="submit" id="login-btn"
            class="w-full bg-blue-800 text-white rounded-lg py-2.5 font-semibold hover:bg-blue-900 transition">
            Entrar
          </button>
          <div id="login-error" class="mt-3 text-red-600 text-sm text-center hidden"></div>
        </form>
      </div>
    </div>
  `;
}

async function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;
  const btn = document.getElementById('login-btn');
  const err = document.getElementById('login-error');

  btn.disabled = true;
  btn.textContent = 'Entrando...';
  err.classList.add('hidden');

  try {
    const res = await API.login(email, password);
    currentUser = res.user;
    localStorage.setItem('user', JSON.stringify(currentUser));
    navigate('dashboard');
  } catch (e) {
    err.textContent = e.message;
    err.classList.remove('hidden');
    btn.disabled = false;
    btn.textContent = 'Entrar';
  }
}

async function handleLogout() {
  await API.logout().catch(() => {});
  currentUser = null;
  localStorage.removeItem('user');
  clearIntervals();
  navigate('login');
}

// ─── Dashboard ──────────────────────────────────────────────────────
async function renderDashboard() {
  clearIntervals();
  renderLayout('Dashboard', '<div class="flex justify-center py-10"><div class="spinner"></div></div>', 'dashboard');

  try {
    const [status, todaySchedules, swaps] = await Promise.all([
      API.getStatus(),
      API.getSchedules({ from: today(), to: today() }),
      API.getSwaps({ mine: true, status: 'pending' }),
    ]);

    const mySchedule = status.my_schedule;
    const onDuty = status.on_duty;
    const isOnDuty = mySchedule && mySchedule.checkin_active;
    const now = new Date();
    const timeStr = now.toTimeString().slice(0, 5);
    const inSupportHours = timeStr >= '08:30' && timeStr <= '23:30';

    const scheduleHtml = todaySchedules.map(s => {
      const isMine = s.user_id === currentUser.id;
      const isActive = s.checkin_active;
      const isCurrent = timeStr >= s.start_time && timeStr <= s.end_time;
      return `
        <div class="schedule-slot flex items-center justify-between p-3 rounded-lg border
          ${isMine ? 'mine-schedule bg-blue-50 border-blue-200' : 'bg-white border-gray-100'}
          ${isCurrent ? 'ring-2 ring-blue-400' : ''}">
          <div class="flex items-center gap-3">
            <div class="w-2 h-2 rounded-full ${isActive ? 'bg-green-500 status-dot-active' : 'bg-gray-300'}"></div>
            <div>
              <span class="font-medium text-sm ${isMine ? 'text-blue-800' : 'text-gray-800'}">
                ${s.user_name} ${isMine ? '<span class="text-xs text-blue-500">(voce)</span>' : ''}
              </span>
              <div class="text-xs text-gray-500">${s.start_time} - ${s.end_time}</div>
            </div>
          </div>
          <div class="flex items-center gap-2">
            ${isActive ? '<span class="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">ON</span>' :
              isCurrent ? '<span class="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-medium">Sem check-in</span>' :
              '<span class="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">Aguardando</span>'}
            ${isMine ? `<button onclick="requestSwap(${s.id})"
              class="text-xs text-blue-600 hover:text-blue-800 underline">Trocar</button>` : ''}
          </div>
        </div>
      `;
    }).join('') || '<p class="text-gray-400 text-sm text-center py-4">Nenhum plantao hoje</p>';

    const pendingSwapsHtml = swaps.length > 0 ? `
      <div class="bg-orange-50 border border-orange-200 rounded-xl p-4 mb-6">
        <h3 class="font-semibold text-orange-800 mb-2">Pedidos de troca pendentes (${swaps.length})</h3>
        ${swaps.map(sw => `
          <div class="flex items-center justify-between py-2 border-b border-orange-100 last:border-0">
            <div class="text-sm">
              <span class="font-medium">${sw.requester_name}</span>
              <span class="text-orange-600"> quer trocar</span>
              <span class="text-gray-600"> ${sw.date} ${sw.start_time}-${sw.end_time}</span>
            </div>
            ${sw.requester_id !== currentUser.id ? `
            <div class="flex gap-2">
              <button onclick="respondSwap(${sw.id}, 'accept')"
                class="text-xs bg-green-600 text-white px-3 py-1 rounded-full hover:bg-green-700">Aceitar</button>
              <button onclick="respondSwap(${sw.id}, 'reject')"
                class="text-xs bg-gray-200 text-gray-700 px-3 py-1 rounded-full hover:bg-gray-300">Recusar</button>
            </div>` : `
            <span class="text-xs text-orange-500">Aguardando resposta</span>`}
          </div>
        `).join('')}
      </div>
    ` : '';

    const content = `
      <!-- Check-in Card -->
      <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
        <div class="flex flex-col sm:flex-row items-center gap-6">
          <!-- Big ON/OFF Button -->
          <div class="flex flex-col items-center gap-3">
            <button id="checkin-btn" onclick="toggleCheckin()"
              class="btn-checkin w-32 h-32 rounded-full text-white font-bold text-3xl shadow-lg
              ${isOnDuty ? 'bg-green-500 hover:bg-green-600 btn-on-active' : 'bg-gray-400 hover:bg-gray-500'}
              ${!mySchedule && !isOnDuty ? 'opacity-50' : ''}">
              ${isOnDuty ? 'ON' : 'OFF'}
            </button>
            <p class="text-sm text-gray-500 text-center">
              ${isOnDuty ? 'Voce esta no suporte' :
                mySchedule ? 'Clique para entrar no suporte' :
                'Sem plantao agora'}
            </p>
          </div>

          <!-- Status Info -->
          <div class="flex-1 text-center sm:text-left">
            <h2 class="text-xl font-bold text-gray-800 mb-1">${formatDate(today())}</h2>
            <p class="text-gray-500 text-sm mb-4" id="live-clock">${timeStr}</p>

            ${mySchedule ? `
            <div class="bg-blue-50 rounded-lg p-3 mb-3">
              <p class="text-sm font-medium text-blue-800">Seu plantao hoje</p>
              <p class="text-blue-600">${mySchedule.start_time} - ${mySchedule.end_time}</p>
              ${isOnDuty ? `<p class="text-xs text-green-600 mt-1">Check-in: ${mySchedule.checked_in_at ? new Date(mySchedule.checked_in_at).toLocaleTimeString('pt-BR', {hour:'2-digit',minute:'2-digit'}) : '--'}</p>` : ''}
            </div>` : ''}

            ${onDuty ? `
            <div class="flex items-center gap-2">
              <div class="w-3 h-3 bg-green-500 rounded-full status-dot-active"></div>
              <span class="text-sm text-gray-600">No suporte agora: <strong>${onDuty.name}</strong></span>
            </div>` : inSupportHours ? `
            <div class="flex items-center gap-2">
              <div class="w-3 h-3 bg-red-500 rounded-full"></div>
              <span class="text-sm text-red-600 font-medium">Ninguem confirmou check-in agora!</span>
            </div>` : ''}
          </div>
        </div>
      </div>

      ${pendingSwapsHtml}

      <!-- Today's Schedule -->
      <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <div class="flex items-center justify-between mb-4">
          <h3 class="font-bold text-gray-800">Plantoes de hoje</h3>
          <a href="#schedule" class="text-sm text-blue-600 hover:text-blue-800">Ver agenda completa</a>
        </div>
        <div class="space-y-2">
          ${scheduleHtml}
        </div>
      </div>
    `;

    renderLayout('Dashboard', content, 'dashboard');
    startLiveClock();
    startStatusRefresh();
  } catch (err) {
    renderLayout('Dashboard', `<div class="text-red-600 text-center py-10">${err.message}</div>`, 'dashboard');
  }
}

function startLiveClock() {
  function tick() {
    const el = document.getElementById('live-clock');
    if (!el) return;
    const now = new Date();
    el.textContent = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }
  tick();
  const id = setInterval(tick, 1000);
  if (!statusInterval) statusInterval = id; // reuse slot
}

function startStatusRefresh() {
  notifInterval = setInterval(updateNotifBadge, 30000);
}

function clearIntervals() {
  if (notifInterval) { clearInterval(notifInterval); notifInterval = null; }
  if (statusInterval) { clearInterval(statusInterval); statusInterval = null; }
}

async function toggleCheckin() {
  const btn = document.getElementById('checkin-btn');
  const isOn = btn?.textContent.trim() === 'ON';
  btn.disabled = true;

  try {
    if (isOn) {
      await API.checkOut();
      toast('Check-out realizado!', 'info');
    } else {
      await API.checkIn();
      toast('Check-in realizado! Voce esta no suporte.', 'success');
    }
    await renderDashboard();
  } catch (e) {
    toast(e.message, 'error');
    btn.disabled = false;
  }
}

async function requestSwap(scheduleId) {
  const message = prompt('Mensagem para os colegas (opcional):');
  if (message === null) return; // cancelled

  try {
    await API.requestSwap({ schedule_id: scheduleId, message });
    toast('Pedido de troca enviado! Todos foram notificados.', 'success');
    await renderDashboard();
  } catch (e) {
    toast(e.message, 'error');
  }
}

async function respondSwap(swapId, action) {
  try {
    await API.respondSwap(swapId, action);
    toast(action === 'accept' ? 'Troca aceita!' : 'Troca recusada.', action === 'accept' ? 'success' : 'info');
    await renderDashboard();
  } catch (e) {
    toast(e.message, 'error');
  }
}

// ─── Schedule Manager ───────────────────────────────────────────────
async function renderScheduleManager() {
  clearIntervals();
  renderLayout('Agenda', '<div class="flex justify-center py-10"><div class="spinner"></div></div>', 'schedule');

  const weekStart = getWeekStart(new Date());
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 6);

  try {
    const [schedules, users] = await Promise.all([
      API.getSchedules({ from: formatDateISO(weekStart), to: formatDateISO(weekEnd) }),
      currentUser.is_admin ? API.getUsers() : Promise.resolve([]),
    ]);

    const days = [];
    for (let d = new Date(weekStart); d <= weekEnd; d.setDate(d.getDate() + 1)) {
      days.push(formatDateISO(new Date(d)));
    }

    const byDate = {};
    for (const d of days) byDate[d] = [];
    for (const s of schedules) {
      if (byDate[s.date]) byDate[s.date].push(s);
    }

    const gridHtml = days.map(d => {
      const slots = byDate[d];
      const isToday = d === today();
      return `
        <div class="min-w-[180px] flex-1">
          <div class="text-center mb-2">
            <div class="text-xs font-medium text-gray-500 uppercase">${getDayName(d)}</div>
            <div class="text-lg font-bold ${isToday ? 'text-blue-600' : 'text-gray-800'}">${d.slice(8)}</div>
            ${isToday ? '<div class="w-1.5 h-1.5 bg-blue-500 rounded-full mx-auto mt-0.5"></div>' : ''}
          </div>
          <div class="space-y-1.5">
            ${slots.map(s => {
              const isMine = s.user_id === currentUser.id;
              const isActive = s.checkin_active;
              return `
                <div class="schedule-slot rounded-lg p-2.5 border text-xs
                  ${isMine ? 'mine-schedule bg-blue-50 border-blue-200' : 'bg-white border-gray-100'}">
                  <div class="flex items-center gap-1 mb-1">
                    <div class="w-1.5 h-1.5 rounded-full ${isActive ? 'bg-green-500' : 'bg-gray-300'}"></div>
                    <span class="font-semibold truncate ${isMine ? 'text-blue-800' : 'text-gray-800'}">
                      ${s.user_name.split(' ')[0]}
                    </span>
                  </div>
                  <div class="text-gray-500">${s.start_time} - ${s.end_time}</div>
                  ${isActive ? '<div class="text-green-600 font-medium">ON</div>' : ''}
                  <div class="mt-1.5 flex gap-1 flex-wrap">
                    ${isMine ? `<button onclick="openSwapModal(${s.id}, '${d}', '${s.start_time}', '${s.end_time}')"
                      class="text-blue-600 underline">Trocar</button>` : ''}
                    ${currentUser.is_admin ? `
                    <button onclick="deleteSchedule(${s.id})"
                      class="text-red-400 hover:text-red-600">&#x2715;</button>` : ''}
                  </div>
                </div>
              `;
            }).join('') || `<div class="text-gray-300 text-xs text-center py-2">—</div>`}
            ${currentUser.is_admin ? `
            <button onclick="openAddScheduleModal('${d}')"
              class="w-full text-xs text-gray-400 hover:text-blue-500 border border-dashed border-gray-200 hover:border-blue-300 rounded-lg py-2">
              + Adicionar
            </button>` : ''}
          </div>
        </div>
      `;
    }).join('');

    const content = `
      <div class="flex items-center justify-between mb-6">
        <h2 class="text-xl font-bold text-gray-800">Agenda da Semana</h2>
        <div class="text-sm text-gray-500">
          ${formatDate(formatDateISO(weekStart))} - ${formatDate(formatDateISO(weekEnd))}
        </div>
      </div>

      <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 mb-6">
        <div class="flex gap-3 overflow-x-auto pb-2">
          ${gridHtml}
        </div>
      </div>

      <!-- Legend -->
      <div class="flex flex-wrap gap-4 text-sm text-gray-500">
        <div class="flex items-center gap-2">
          <div class="w-3 h-3 rounded-full bg-green-500"></div> ON (confirmado)
        </div>
        <div class="flex items-center gap-2">
          <div class="w-3 h-3 rounded-full bg-gray-300"></div> Aguardando check-in
        </div>
        <div class="flex items-center gap-2">
          <div class="w-3 h-8 rounded bg-blue-100 border-l-4 border-blue-400"></div> Seus plantoes
        </div>
      </div>
    `;

    renderLayout('Agenda', content, 'schedule');
  } catch (err) {
    renderLayout('Agenda', `<div class="text-red-600 text-center py-10">${err.message}</div>`, 'schedule');
  }
}

function openSwapModal(scheduleId, date, startTime, endTime) {
  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal-box">
      <h3 class="text-lg font-bold text-gray-800 mb-4">Solicitar Troca de Plantao</h3>
      <div class="bg-blue-50 rounded-lg p-3 mb-4 text-sm">
        <p><strong>Data:</strong> ${formatDate(date)}</p>
        <p><strong>Horario:</strong> ${startTime} - ${endTime}</p>
      </div>
      <div class="mb-4">
        <label class="block text-sm font-medium text-gray-700 mb-1">Mensagem (opcional)</label>
        <textarea id="swap-message" rows="3" placeholder="Ex: Preciso sair mais cedo esse dia..."
          class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none resize-none"></textarea>
      </div>
      <p class="text-sm text-gray-500 mb-4">Todos os colaboradores serao notificados por email e pelo sistema.</p>
      <div class="flex gap-3">
        <button onclick="this.closest('.modal-backdrop').remove()"
          class="flex-1 border border-gray-300 text-gray-700 rounded-lg py-2 text-sm hover:bg-gray-50">Cancelar</button>
        <button onclick="submitSwapRequest(${scheduleId}, this)"
          class="flex-1 bg-blue-800 text-white rounded-lg py-2 text-sm font-semibold hover:bg-blue-900">Solicitar Troca</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
}

async function submitSwapRequest(scheduleId, btn) {
  const message = document.getElementById('swap-message').value;
  btn.disabled = true;
  btn.textContent = 'Enviando...';
  try {
    await API.requestSwap({ schedule_id: scheduleId, message });
    btn.closest('.modal-backdrop').remove();
    toast('Pedido de troca enviado! Todos foram notificados.', 'success');
  } catch (e) {
    toast(e.message, 'error');
    btn.disabled = false;
    btn.textContent = 'Solicitar Troca';
  }
}

function openAddScheduleModal(date, users) {
  // Fetch users list
  API.getUsers().then(users => {
    const modal = document.createElement('div');
    modal.className = 'modal-backdrop';
    modal.innerHTML = `
      <div class="modal-box">
        <h3 class="text-lg font-bold text-gray-800 mb-4">Adicionar Plantao</h3>
        <div class="space-y-3">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Data</label>
            <input type="date" id="new-sched-date" value="${date}"
              class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500">
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Colaborador</label>
            <select id="new-sched-user" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500">
              ${users.map(u => `<option value="${u.id}">${u.name}</option>`).join('')}
            </select>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Inicio</label>
              <input type="time" id="new-sched-start" value="08:30" min="08:30" max="23:30"
                class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500">
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Fim</label>
              <input type="time" id="new-sched-end" value="16:00" min="08:30" max="23:30"
                class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500">
            </div>
          </div>
        </div>
        <div class="flex gap-3 mt-5">
          <button onclick="this.closest('.modal-backdrop').remove()"
            class="flex-1 border border-gray-300 text-gray-700 rounded-lg py-2 text-sm hover:bg-gray-50">Cancelar</button>
          <button onclick="submitNewSchedule(this)"
            class="flex-1 bg-blue-800 text-white rounded-lg py-2 text-sm font-semibold hover:bg-blue-900">Adicionar</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  }).catch(err => toast(err.message, 'error'));
}

async function submitNewSchedule(btn) {
  const date = document.getElementById('new-sched-date').value;
  const user_id = document.getElementById('new-sched-user').value;
  const start_time = document.getElementById('new-sched-start').value;
  const end_time = document.getElementById('new-sched-end').value;

  if (!date || !user_id || !start_time || !end_time) {
    toast('Preencha todos os campos', 'error');
    return;
  }
  if (start_time >= end_time) {
    toast('Horario de inicio deve ser antes do fim', 'error');
    return;
  }

  btn.disabled = true;
  btn.textContent = 'Salvando...';
  try {
    await API.createSchedule({ user_id: parseInt(user_id), date, start_time, end_time });
    btn.closest('.modal-backdrop').remove();
    toast('Plantao adicionado!', 'success');
    await renderScheduleManager();
  } catch (e) {
    toast(e.message, 'error');
    btn.disabled = false;
    btn.textContent = 'Adicionar';
  }
}

async function deleteSchedule(id) {
  if (!confirm('Remover este plantao?')) return;
  try {
    await API.deleteSchedule(id);
    toast('Plantao removido.', 'info');
    await renderScheduleManager();
  } catch (e) {
    toast(e.message, 'error');
  }
}

// ─── Swaps ──────────────────────────────────────────────────────────
async function renderSwaps() {
  clearIntervals();
  renderLayout('Trocas', '<div class="flex justify-center py-10"><div class="spinner"></div></div>', 'swaps');

  try {
    const swaps = await API.getSwaps();

    const pending = swaps.filter(s => s.status === 'pending');
    const history = swaps.filter(s => s.status !== 'pending');

    const swapCard = (sw) => {
      const isRequester = sw.requester_id === currentUser.id;
      const statusColors = {
        pending: 'bg-orange-100 text-orange-700',
        accepted: 'bg-green-100 text-green-700',
        rejected: 'bg-red-100 text-red-700',
        cancelled: 'bg-gray-100 text-gray-500',
      };
      const statusLabels = {
        pending: 'Pendente',
        accepted: 'Aceito',
        rejected: 'Recusado',
        cancelled: 'Cancelado',
      };

      return `
        <div class="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
          <div class="flex items-start justify-between mb-2">
            <div>
              <span class="font-semibold text-gray-800">${sw.requester_name}</span>
              <span class="text-gray-500 text-sm"> quer trocar</span>
            </div>
            <span class="text-xs px-2 py-1 rounded-full font-medium ${statusColors[sw.status] || ''}">
              ${statusLabels[sw.status] || sw.status}
            </span>
          </div>
          <div class="text-sm text-gray-600 mb-2">
            <strong>Plantao:</strong> ${formatDate(sw.date)} ${sw.start_time} - ${sw.end_time}
          </div>
          ${sw.message ? `<p class="text-sm text-gray-500 italic mb-2">"${sw.message}"</p>` : ''}
          ${sw.target_name ? `<p class="text-xs text-gray-400">Para: ${sw.target_name}</p>` : ''}
          <div class="text-xs text-gray-400 mt-1">${new Date(sw.created_at).toLocaleString('pt-BR')}</div>
          ${sw.status === 'pending' ? `
          <div class="flex gap-2 mt-3">
            ${!isRequester ? `
            <button onclick="respondSwapPage(${sw.id}, 'accept')"
              class="flex-1 bg-green-600 text-white text-sm rounded-lg py-1.5 font-semibold hover:bg-green-700">
              Aceitar troca
            </button>
            <button onclick="respondSwapPage(${sw.id}, 'reject')"
              class="px-4 bg-gray-100 text-gray-700 text-sm rounded-lg py-1.5 hover:bg-gray-200">
              Recusar
            </button>` : `
            <button onclick="cancelSwap(${sw.id})"
              class="text-sm text-red-500 hover:text-red-700 underline">Cancelar pedido</button>
            `}
          </div>` : ''}
        </div>
      `;
    };

    const content = `
      <h2 class="text-xl font-bold text-gray-800 mb-6">Trocas de Plantao</h2>

      ${pending.length > 0 ? `
      <div class="mb-8">
        <h3 class="font-semibold text-gray-700 mb-3 flex items-center gap-2">
          <span class="w-2 h-2 bg-orange-500 rounded-full"></span>
          Pendentes (${pending.length})
        </h3>
        <div class="space-y-3">${pending.map(swapCard).join('')}</div>
      </div>` : `
      <div class="bg-gray-50 rounded-xl p-8 text-center text-gray-400 mb-8">
        <p>Nenhum pedido de troca pendente</p>
      </div>`}

      ${history.length > 0 ? `
      <div>
        <h3 class="font-semibold text-gray-700 mb-3">Historico</h3>
        <div class="space-y-3">${history.map(swapCard).join('')}</div>
      </div>` : ''}
    `;

    renderLayout('Trocas', content, 'swaps');
  } catch (err) {
    renderLayout('Trocas', `<div class="text-red-600 text-center py-10">${err.message}</div>`, 'swaps');
  }
}

async function respondSwapPage(swapId, action) {
  try {
    await API.respondSwap(swapId, action);
    toast(action === 'accept' ? 'Troca aceita! O plantao agora e seu.' : 'Troca recusada.', action === 'accept' ? 'success' : 'info');
    await renderSwaps();
  } catch (e) {
    toast(e.message, 'error');
  }
}

async function cancelSwap(swapId) {
  if (!confirm('Cancelar este pedido?')) return;
  try {
    await API.cancelSwap(swapId);
    toast('Pedido cancelado.', 'info');
    await renderSwaps();
  } catch (e) {
    toast(e.message, 'error');
  }
}

// ─── Notifications ──────────────────────────────────────────────────
async function renderNotifications() {
  clearIntervals();
  renderLayout('Notificacoes', '<div class="flex justify-center py-10"><div class="spinner"></div></div>', 'notifications');

  try {
    const notifications = await API.getNotifications();
    await API.readAll();

    const typeIcons = {
      checkin: '✅',
      checkout: '🔴',
      swap_request: '🔄',
      swap_accepted: '🤝',
      swap_rejected: '❌',
      missing_checkin: '⚠️',
    };

    const notifsHtml = notifications.map(n => `
      <div class="flex items-start gap-3 p-4 bg-white rounded-xl border border-gray-100 shadow-sm
        ${!n.is_read ? 'border-blue-200 bg-blue-50' : ''}">
        <span class="text-xl">${typeIcons[n.type] || '🔔'}</span>
        <div class="flex-1">
          <p class="text-sm text-gray-800">${n.message}</p>
          <p class="text-xs text-gray-400 mt-1">${new Date(n.created_at).toLocaleString('pt-BR')}</p>
        </div>
        ${!n.is_read ? '<div class="w-2 h-2 bg-blue-500 rounded-full mt-1.5"></div>' : ''}
      </div>
    `).join('') || `
      <div class="text-center py-12 text-gray-400">
        <p class="text-4xl mb-2">🔔</p>
        <p>Nenhuma notificacao</p>
      </div>
    `;

    const content = `
      <div class="flex items-center justify-between mb-6">
        <h2 class="text-xl font-bold text-gray-800">Notificacoes</h2>
      </div>
      <div class="space-y-3 max-w-2xl">${notifsHtml}</div>
    `;

    renderLayout('Notificacoes', content, 'notifications');
    const badge = document.getElementById('notif-badge');
    if (badge) badge.classList.add('hidden');
  } catch (err) {
    renderLayout('Notificacoes', `<div class="text-red-600 text-center py-10">${err.message}</div>`, 'notifications');
  }
}

// ─── Admin ──────────────────────────────────────────────────────────
async function renderAdmin() {
  if (!currentUser?.is_admin) { navigate('dashboard'); return; }
  clearIntervals();
  renderLayout('Admin', '<div class="flex justify-center py-10"><div class="spinner"></div></div>', 'admin');

  try {
    const users = await API.getUsers();

    const usersHtml = users.map(u => `
      <tr class="border-b border-gray-100 hover:bg-gray-50">
        <td class="py-3 px-4">
          <div class="font-medium text-gray-800">${u.name}</div>
          <div class="text-sm text-gray-500">${u.email}</div>
        </td>
        <td class="py-3 px-4">
          <span class="text-xs px-2 py-1 rounded-full ${u.is_admin ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-600'}">
            ${u.is_admin ? 'Admin' : 'Colaborador'}
          </span>
        </td>
        <td class="py-3 px-4">
          <span class="text-xs px-2 py-1 rounded-full ${u.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}">
            ${u.is_active ? 'Ativo' : 'Inativo'}
          </span>
        </td>
        <td class="py-3 px-4">
          <div class="flex gap-2">
            <button onclick="editUser(${u.id}, '${u.name}', '${u.email}', ${u.is_admin}, ${u.is_active})"
              class="text-xs text-blue-600 hover:text-blue-800">Editar</button>
            ${u.id !== currentUser.id ? `
            <button onclick="toggleUserActive(${u.id}, ${u.is_active})"
              class="text-xs ${u.is_active ? 'text-red-500 hover:text-red-700' : 'text-green-600 hover:text-green-800'}">
              ${u.is_active ? 'Desativar' : 'Ativar'}
            </button>` : ''}
          </div>
        </td>
      </tr>
    `).join('');

    const content = `
      <h2 class="text-xl font-bold text-gray-800 mb-6">Administracao</h2>

      <!-- Users Management -->
      <div class="bg-white rounded-2xl shadow-sm border border-gray-100 mb-6">
        <div class="flex items-center justify-between p-5 border-b border-gray-100">
          <h3 class="font-bold text-gray-800">Colaboradores</h3>
          <button onclick="openCreateUserModal()"
            class="bg-blue-800 text-white text-sm px-4 py-2 rounded-lg hover:bg-blue-900">
            + Novo colaborador
          </button>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full">
            <thead>
              <tr class="text-xs text-gray-400 uppercase border-b border-gray-100">
                <th class="text-left py-3 px-4">Nome / Email</th>
                <th class="text-left py-3 px-4">Perfil</th>
                <th class="text-left py-3 px-4">Status</th>
                <th class="text-left py-3 px-4">Acoes</th>
              </tr>
            </thead>
            <tbody>${usersHtml}</tbody>
          </table>
        </div>
      </div>

      <!-- Bulk schedule creator -->
      <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
        <h3 class="font-bold text-gray-800 mb-4">Criar plantoes em massa</h3>
        <p class="text-sm text-gray-500 mb-4">Crie a agenda semanal rapidamente distribuindo os plantoes entre os colaboradores.</p>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Semana a partir de</label>
            <input type="date" id="bulk-week-start" value="${today()}"
              class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500">
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Colaborador</label>
            <select id="bulk-user" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500">
              ${users.filter(u => u.is_active).map(u => `<option value="${u.id}">${u.name}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Plantao</label>
            <select id="bulk-shift" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500">
              <option value="08:30-15:00">Manha: 08:30 - 15:00</option>
              <option value="15:00-23:30">Tarde/Noite: 15:00 - 23:30</option>
              <option value="08:30-23:30">Integral: 08:30 - 23:30</option>
            </select>
          </div>
        </div>
        <div class="mb-4">
          <label class="block text-sm font-medium text-gray-700 mb-1">Dias da semana</label>
          <div class="flex flex-wrap gap-2" id="bulk-days">
            ${['Dom','Seg','Ter','Qua','Qui','Sex','Sab'].map((d, i) => `
              <label class="flex items-center gap-1 cursor-pointer">
                <input type="checkbox" value="${i}" class="bulk-day" ${i >= 1 && i <= 5 ? 'checked' : ''}>
                <span class="text-sm">${d}</span>
              </label>
            `).join('')}
          </div>
        </div>
        <button onclick="submitBulkSchedule()"
          class="bg-green-600 text-white px-5 py-2 rounded-lg text-sm font-semibold hover:bg-green-700">
          Criar plantoes
        </button>
      </div>
    `;

    renderLayout('Admin', content, 'admin');
  } catch (err) {
    renderLayout('Admin', `<div class="text-red-600 text-center py-10">${err.message}</div>`, 'admin');
  }
}

function openCreateUserModal() {
  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal-box">
      <h3 class="text-lg font-bold text-gray-800 mb-4">Novo Colaborador</h3>
      <div class="space-y-3">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Nome</label>
          <input type="text" id="new-user-name" placeholder="Nome completo"
            class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none">
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Email</label>
          <input type="email" id="new-user-email" placeholder="email@voa.delivery"
            class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none">
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Senha</label>
          <input type="password" id="new-user-password" placeholder="Senha inicial"
            class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none">
        </div>
        <div class="flex items-center gap-2">
          <input type="checkbox" id="new-user-admin">
          <label for="new-user-admin" class="text-sm text-gray-700">Administrador</label>
        </div>
      </div>
      <div class="flex gap-3 mt-5">
        <button onclick="this.closest('.modal-backdrop').remove()"
          class="flex-1 border border-gray-300 text-gray-700 rounded-lg py-2 text-sm hover:bg-gray-50">Cancelar</button>
        <button onclick="submitCreateUser(this)"
          class="flex-1 bg-blue-800 text-white rounded-lg py-2 text-sm font-semibold hover:bg-blue-900">Criar</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
}

async function submitCreateUser(btn) {
  const name = document.getElementById('new-user-name').value.trim();
  const email = document.getElementById('new-user-email').value.trim();
  const password = document.getElementById('new-user-password').value;
  const is_admin = document.getElementById('new-user-admin').checked;

  if (!name || !email || !password) { toast('Preencha todos os campos', 'error'); return; }

  btn.disabled = true;
  btn.textContent = 'Criando...';
  try {
    await API.createUser({ name, email, password, is_admin });
    btn.closest('.modal-backdrop').remove();
    toast('Colaborador criado!', 'success');
    await renderAdmin();
  } catch (e) {
    toast(e.message, 'error');
    btn.disabled = false;
    btn.textContent = 'Criar';
  }
}

function editUser(id, name, email, is_admin, is_active) {
  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal-box">
      <h3 class="text-lg font-bold text-gray-800 mb-4">Editar Colaborador</h3>
      <div class="space-y-3">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Nome</label>
          <input type="text" id="edit-user-name" value="${name}"
            class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none">
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Email</label>
          <input type="email" id="edit-user-email" value="${email}"
            class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none">
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Nova senha (deixe em branco para manter)</label>
          <input type="password" id="edit-user-password" placeholder="Nova senha..."
            class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none">
        </div>
        <div class="flex items-center gap-2">
          <input type="checkbox" id="edit-user-admin" ${is_admin ? 'checked' : ''}>
          <label for="edit-user-admin" class="text-sm text-gray-700">Administrador</label>
        </div>
      </div>
      <div class="flex gap-3 mt-5">
        <button onclick="this.closest('.modal-backdrop').remove()"
          class="flex-1 border border-gray-300 text-gray-700 rounded-lg py-2 text-sm hover:bg-gray-50">Cancelar</button>
        <button onclick="submitEditUser(${id}, this)"
          class="flex-1 bg-blue-800 text-white rounded-lg py-2 text-sm font-semibold hover:bg-blue-900">Salvar</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
}

async function submitEditUser(id, btn) {
  const name = document.getElementById('edit-user-name').value.trim();
  const email = document.getElementById('edit-user-email').value.trim();
  const password = document.getElementById('edit-user-password').value;
  const is_admin = document.getElementById('edit-user-admin').checked;

  const data = { name, email, is_admin };
  if (password) data.password = password;

  btn.disabled = true;
  btn.textContent = 'Salvando...';
  try {
    await API.updateUser(id, data);
    btn.closest('.modal-backdrop').remove();
    toast('Colaborador atualizado!', 'success');
    await renderAdmin();
  } catch (e) {
    toast(e.message, 'error');
    btn.disabled = false;
    btn.textContent = 'Salvar';
  }
}

async function toggleUserActive(id, currentActive) {
  const action = currentActive ? 'desativar' : 'ativar';
  if (!confirm(`Deseja ${action} este colaborador?`)) return;
  try {
    await API.updateUser(id, { is_active: !currentActive });
    toast(`Colaborador ${currentActive ? 'desativado' : 'ativado'}!`, 'info');
    await renderAdmin();
  } catch (e) {
    toast(e.message, 'error');
  }
}

async function submitBulkSchedule() {
  const weekStartStr = document.getElementById('bulk-week-start').value;
  const userId = parseInt(document.getElementById('bulk-user').value);
  const shiftValue = document.getElementById('bulk-shift').value;
  const [start_time, end_time] = shiftValue.split('-');
  const checkedDays = [...document.querySelectorAll('.bulk-day:checked')].map(el => parseInt(el.value));

  if (!weekStartStr || !userId || checkedDays.length === 0) {
    toast('Preencha todos os campos e selecione ao menos um dia', 'error');
    return;
  }

  const schedules = [];
  const weekStart = new Date(weekStartStr + 'T00:00:00');

  for (const dayOfWeek of checkedDays) {
    const d = new Date(weekStart);
    const diff = dayOfWeek - d.getDay();
    d.setDate(d.getDate() + diff);
    if (d < weekStart) d.setDate(d.getDate() + 7);
    schedules.push({ user_id: userId, date: formatDateISO(d), start_time, end_time });
  }

  try {
    const res = await API.bulkCreateSchedules(schedules);
    toast(`${res.created} plantoes criados!`, 'success');
    await renderAdmin();
  } catch (e) {
    toast(e.message, 'error');
  }
}

// ─── Utilities ──────────────────────────────────────────────────────
function today() {
  return new Date().toISOString().slice(0, 10);
}

function formatDateISO(date) {
  const d = new Date(date);
  return d.toISOString().slice(0, 10);
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T12:00:00');
  return d.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' });
}

function getDayName(dateStr) {
  const d = new Date(dateStr + 'T12:00:00');
  return d.toLocaleDateString('pt-BR', { weekday: 'short' });
}

function getWeekStart(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day;
  d.setDate(diff);
  return d;
}
