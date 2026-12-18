const API_BASE_URL = 'http://localhost:3000';

const STATUS_LABELS = {
  open: 'Open',
  'in-progress': 'Pending / In Progress',
  closed: 'Closed',
};

const PRIORITY_LABELS = {
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

const NAV_HEADERS = {
  dashboard: {
    title: 'Support Ticket Dashboard',
    subtitle: 'Real-time overview of customer support requests and team workload',
  },
  all: {
    title: 'All Support Tickets',
    subtitle: 'Browse, search, and manage every ticket in the queue',
  },
  open: {
    title: 'Open Tickets',
    subtitle: 'New and unassigned requests awaiting action',
  },
  'in-progress': {
    title: 'Pending / In Progress',
    subtitle: 'Active tickets currently being worked by support teams',
  },
  closed: {
    title: 'Closed Tickets',
    subtitle: 'Resolved and completed support tickets',
  },
  'high-priority': {
    title: 'High Priority Queue',
    subtitle: 'Critical issues requiring fast response and resolution',
  },
};

const state = {
  tickets: [],
  summary: null,
  activeNav: 'dashboard',
  filters: {
    status: '',
    priority: '',
    category: '',
    search: '',
  },
  editingTicketId: null,
  viewingTicketId: null,
  deletingTicketId: null,
  isBackendOnline: false,
};

// DOM references
const el = {
  sidebar: document.getElementById('sidebar'),
  sidebarOverlay: document.getElementById('sidebarOverlay'),
  openSidebarBtn: document.getElementById('openSidebarBtn'),
  closeSidebarBtn: document.getElementById('closeSidebarBtn'),
  navItems: document.querySelectorAll('.nav-item'),

  pageTitle: document.getElementById('pageTitle'),
  pageSubtitle: document.getElementById('pageSubtitle'),

  apiStatusCard: document.getElementById('apiStatusCard'),
  apiStatusText: document.getElementById('apiStatusText'),
  apiErrorBanner: document.getElementById('apiErrorBanner'),
  apiErrorMessage: document.getElementById('apiErrorMessage'),
  retryConnectionBtn: document.getElementById('retryConnectionBtn'),

  refreshBtn: document.getElementById('refreshBtn'),
  newTicketBtn: document.getElementById('newTicketBtn'),
  sidebarNewTicketBtn: document.getElementById('sidebarNewTicketBtn'),

  summarySection: document.getElementById('summarySection'),
  totalTicketsCount: document.getElementById('totalTicketsCount'),
  openTicketsCount: document.getElementById('openTicketsCount'),
  pendingTicketsCount: document.getElementById('pendingTicketsCount'),
  closedTicketsCount: document.getElementById('closedTicketsCount'),
  kpiCards: document.querySelectorAll('.kpi-card'),

  navTotalBadge: document.getElementById('navTotalBadge'),
  navOpenBadge: document.getElementById('navOpenBadge'),
  navProgressBadge: document.getElementById('navProgressBadge'),
  navClosedBadge: document.getElementById('navClosedBadge'),
  navHighBadge: document.getElementById('navHighBadge'),

  highPrioritySection: document.getElementById('highPrioritySection'),
  highPriorityCountPill: document.getElementById('highPriorityCountPill'),
  highPriorityList: document.getElementById('highPriorityList'),

  resultsCounter: document.getElementById('resultsCounter'),
  searchInput: document.getElementById('searchInput'),
  statusFilter: document.getElementById('statusFilter'),
  priorityFilter: document.getElementById('priorityFilter'),
  categoryFilter: document.getElementById('categoryFilter'),
  clearFiltersBtn: document.getElementById('clearFiltersBtn'),
  ticketTableBody: document.getElementById('ticketTableBody'),

  // Form Modal
  ticketFormModal: document.getElementById('ticketFormModal'),
  ticketFormTitle: document.getElementById('ticketFormTitle'),
  ticketFormSubtitle: document.getElementById('ticketFormSubtitle'),
  closeFormModalBtn: document.getElementById('closeFormModalBtn'),
  cancelFormBtn: document.getElementById('cancelFormBtn'),
  ticketForm: document.getElementById('ticketForm'),
  ticketIdField: document.getElementById('ticketIdField'),
  formErrorBox: document.getElementById('formErrorBox'),
  titleInput: document.getElementById('titleInput'),
  categoryInput: document.getElementById('categoryInput'),
  assignedToInput: document.getElementById('assignedToInput'),
  priorityInput: document.getElementById('priorityInput'),
  statusInput: document.getElementById('statusInput'),
  descriptionInput: document.getElementById('descriptionInput'),
  submitFormBtn: document.getElementById('submitFormBtn'),

  // View Modal
  viewTicketModal: document.getElementById('viewTicketModal'),
  viewTicketIdBadge: document.getElementById('viewTicketIdBadge'),
  viewTicketTitle: document.getElementById('viewTicketTitle'),
  closeViewModalBtn: document.getElementById('closeViewModalBtn'),
  closeViewFooterBtn: document.getElementById('closeViewFooterBtn'),
  viewTicketStatus: document.getElementById('viewTicketStatus'),
  viewTicketPriority: document.getElementById('viewTicketPriority'),
  viewTicketCategory: document.getElementById('viewTicketCategory'),
  viewTicketAssignedTo: document.getElementById('viewTicketAssignedTo'),
  viewTicketDescription: document.getElementById('viewTicketDescription'),
  quickStatusSelect: document.getElementById('quickStatusSelect'),
  saveQuickStatusBtn: document.getElementById('saveQuickStatusBtn'),
  viewEditBtn: document.getElementById('viewEditBtn'),
  viewDeleteBtn: document.getElementById('viewDeleteBtn'),

  // Delete Modal
  deleteConfirmModal: document.getElementById('deleteConfirmModal'),
  closeDeleteModalBtn: document.getElementById('closeDeleteModalBtn'),
  cancelDeleteBtn: document.getElementById('cancelDeleteBtn'),
  confirmDeleteBtn: document.getElementById('confirmDeleteBtn'),
  deleteConfirmText: document.getElementById('deleteConfirmText'),

  toastContainer: document.getElementById('toastContainer'),
};

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function debounce(fn, delayMs) {
  let timerId = null;
  return (...args) => {
    clearTimeout(timerId);
    timerId = setTimeout(() => fn(...args), delayMs);
  };
}

/**
 * Wrapper around fetch for communicating with the Node.js Support Ticket API.
 */
async function apiRequest(path, options = {}) {
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  };

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, config);
  } catch (networkError) {
    const err = new Error(
      `Cannot connect to backend at ${API_BASE_URL}. Ensure "node server.js" is running.`
    );
    err.isNetworkError = true;
    throw err;
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const message = data && data.message ? data.message : `Request failed (${response.status})`;
    const err = new Error(message);
    err.status = response.status;
    throw err;
  }

  return data;
}

function setConnectionStatus(online, errorMessage = '') {
  state.isBackendOnline = online;
  el.apiStatusCard.classList.toggle('online', online);
  el.apiStatusCard.classList.toggle('offline', !online);
  el.apiStatusText.textContent = online ? 'API Connected' : 'API Offline';

  if (online) {
    el.apiErrorBanner.classList.add('hidden');
  } else {
    el.apiErrorMessage.textContent =
      errorMessage || `Make sure the Node.js backend is running at ${API_BASE_URL}.`;
    el.apiErrorBanner.classList.remove('hidden');
  }
}

function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <span>${escapeHtml(message)}</span>
    <button type="button" class="btn btn-ghost btn-sm" aria-label="Dismiss notification">✕</button>
  `;
  toast.querySelector('button').addEventListener('click', () => toast.remove());
  el.toastContainer.appendChild(toast);

  setTimeout(() => {
    if (toast.isConnected) {
      toast.remove();
    }
  }, 4200);
}

function buildTicketsQuery() {
  const params = new URLSearchParams();
  if (state.filters.status) params.set('status', state.filters.status);
  if (state.filters.priority) params.set('priority', state.filters.priority);
  if (state.filters.category.trim()) params.set('category', state.filters.category.trim());

  const qs = params.toString();
  return qs ? `/tickets?${qs}` : '/tickets';
}

async function loadDashboardData() {
  el.refreshBtn.disabled = true;

  try {
    const [summaryData, ticketsData] = await Promise.all([
      apiRequest('/summary'),
      apiRequest(buildTicketsQuery()),
    ]);

    state.summary = summaryData;
    state.tickets = Array.isArray(ticketsData.tickets) ? ticketsData.tickets : [];

    setConnectionStatus(true);
    renderSummary();
    renderTicketTable();
  } catch (error) {
    if (error.isNetworkError) {
      state.tickets = [];
      state.summary = null;
      setConnectionStatus(false, error.message);
      renderOfflineSummary();
      renderOfflineTable(error.message);
    } else {
      showToast(error.message, 'error');
    }
  } finally {
    el.refreshBtn.disabled = false;
  }
}

async function refreshTicketsOnly() {
  try {
    const ticketsData = await apiRequest(buildTicketsQuery());
    state.tickets = Array.isArray(ticketsData.tickets) ? ticketsData.tickets : [];
    setConnectionStatus(true);
    renderTicketTable();
  } catch (error) {
    if (error.isNetworkError) {
      state.tickets = [];
      setConnectionStatus(false, error.message);
      renderOfflineTable(error.message);
    } else {
      showToast(error.message, 'error');
    }
  }
}

function renderSummary() {
  if (!state.summary) return;
  const { totalTickets, countByStatus, unresolvedHighPriority } = state.summary;
  const openCount = countByStatus?.open ?? 0;
  const inProgressCount = countByStatus?.inProgress ?? 0;
  const closedCount = countByStatus?.closed ?? 0;
  const highList = Array.isArray(unresolvedHighPriority) ? unresolvedHighPriority : [];

  el.totalTicketsCount.textContent = totalTickets ?? 0;
  el.openTicketsCount.textContent = openCount;
  el.pendingTicketsCount.textContent = inProgressCount;
  el.closedTicketsCount.textContent = closedCount;

  el.navTotalBadge.textContent = totalTickets ?? 0;
  el.navOpenBadge.textContent = openCount;
  el.navProgressBadge.textContent = inProgressCount;
  el.navClosedBadge.textContent = closedCount;
  el.navHighBadge.textContent = highList.length;

  el.highPriorityCountPill.textContent = highList.length;

  if (highList.length > 0 && state.activeNav === 'dashboard') {
    el.highPrioritySection.classList.remove('hidden');
    el.highPriorityList.innerHTML = highList
      .map(
        (ticket) => `
          <button class="priority-chip" type="button" data-view-id="${ticket.id}">
            <span class="priority-chip-id">#${ticket.id}</span>
            <span>${escapeHtml(ticket.title)}</span>
            <span class="badge badge-status-${escapeHtml(ticket.status)}">
              ${escapeHtml(STATUS_LABELS[ticket.status] || ticket.status)}
            </span>
          </button>
        `
      )
      .join('');
  } else {
    el.highPrioritySection.classList.add('hidden');
    el.highPriorityList.innerHTML = '';
  }
}

function renderOfflineSummary() {
  el.totalTicketsCount.textContent = '—';
  el.openTicketsCount.textContent = '—';
  el.pendingTicketsCount.textContent = '—';
  el.closedTicketsCount.textContent = '—';
  el.navTotalBadge.textContent = '0';
  el.navOpenBadge.textContent = '0';
  el.navProgressBadge.textContent = '0';
  el.navClosedBadge.textContent = '0';
  el.navHighBadge.textContent = '0';
  el.highPrioritySection.classList.add('hidden');
}

function getFilteredTicketsForDisplay() {
  const query = state.filters.search.trim().toLowerCase();
  if (!query) return state.tickets;

  return state.tickets.filter((ticket) => {
    const idMatch = `#${ticket.id}`.includes(query) || String(ticket.id) === query;
    const titleMatch = (ticket.title || '').toLowerCase().includes(query);
    const descMatch = (ticket.description || '').toLowerCase().includes(query);
    const catMatch = (ticket.category || '').toLowerCase().includes(query);
    const assigneeMatch = (ticket.assignedTo || '').toLowerCase().includes(query);
    return idMatch || titleMatch || descMatch || catMatch || assigneeMatch;
  });
}

function renderTicketTable() {
  const visibleTickets = getFilteredTicketsForDisplay();
  const totalFetched = state.tickets.length;

  el.resultsCounter.textContent =
    visibleTickets.length === totalFetched
      ? `Showing ${visibleTickets.length} ticket${visibleTickets.length === 1 ? '' : 's'}`
      : `Showing ${visibleTickets.length} of ${totalFetched} filtered tickets`;

  if (visibleTickets.length === 0) {
    const hasFilters =
      state.filters.status ||
      state.filters.priority ||
      state.filters.category.trim() ||
      state.filters.search.trim();

    el.ticketTableBody.innerHTML = `
      <tr>
        <td colspan="7" class="table-state">
          ${
            hasFilters
              ? 'No tickets match your current search or filter criteria.'
              : 'No support tickets found. Click "New Ticket" to create one.'
          }
        </td>
      </tr>
    `;
    return;
  }

  el.ticketTableBody.innerHTML = visibleTickets
    .map((ticket) => {
      const statusLabel = STATUS_LABELS[ticket.status] || ticket.status;
      const priorityLabel = PRIORITY_LABELS[ticket.priority] || ticket.priority;

      return `
        <tr>
          <td><span class="ticket-id-pill">#${ticket.id}</span></td>
          <td>
            <button class="ticket-title-btn" type="button" data-action="view" data-id="${ticket.id}">
              ${escapeHtml(ticket.title)}
            </button>
            <p class="ticket-desc-preview">${escapeHtml(ticket.description)}</p>
          </td>
          <td><span class="category-tag">${escapeHtml(ticket.category)}</span></td>
          <td>
            <span class="badge badge-prio-${escapeHtml(ticket.priority)}">
              ${escapeHtml(priorityLabel)}
            </span>
          </td>
          <td>
            <span class="badge badge-status-${escapeHtml(ticket.status)}">
              ${escapeHtml(statusLabel)}
            </span>
          </td>
          <td>${escapeHtml(ticket.assignedTo)}</td>
          <td class="text-right">
            <div class="row-actions">
              <button class="action-btn" type="button" data-action="view" data-id="${ticket.id}">
                View
              </button>
              <button class="action-btn" type="button" data-action="edit" data-id="${ticket.id}">
                Edit
              </button>
              <button
                class="action-btn action-btn-danger"
                type="button"
                data-action="delete"
                data-id="${ticket.id}"
              >
                Delete
              </button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');
}

function renderOfflineTable(message) {
  el.resultsCounter.textContent = 'Backend offline';
  el.ticketTableBody.innerHTML = `
    <tr>
      <td colspan="7" class="table-state">
        ${escapeHtml(message)}
      </td>
    </tr>
  `;
}

// Sidebar Navigation
function setActiveNav(navKey) {
  state.activeNav = navKey;
  el.navItems.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.nav === navKey);
  });

  const headerInfo = NAV_HEADERS[navKey] || NAV_HEADERS.dashboard;
  el.pageTitle.textContent = headerInfo.title;
  el.pageSubtitle.textContent = headerInfo.subtitle;

  el.summarySection.classList.toggle('hidden', navKey !== 'dashboard');

  if (navKey === 'dashboard' || navKey === 'all') {
    state.filters.status = '';
    state.filters.priority = '';
  } else if (navKey === 'open' || navKey === 'in-progress' || navKey === 'closed') {
    state.filters.status = navKey;
    state.filters.priority = '';
  } else if (navKey === 'high-priority') {
    state.filters.status = '';
    state.filters.priority = 'high';
  }

  el.statusFilter.value = state.filters.status;
  el.priorityFilter.value = state.filters.priority;

  closeMobileSidebar();
  loadDashboardData();
}

function openMobileSidebar() {
  el.sidebar.classList.add('open');
  el.sidebarOverlay.classList.add('visible');
}

function closeMobileSidebar() {
  el.sidebar.classList.remove('open');
  el.sidebarOverlay.classList.remove('visible');
}

// Create / Edit Modal
function showFormError(message) {
  if (!message) {
    el.formErrorBox.textContent = '';
    el.formErrorBox.classList.add('hidden');
    return;
  }
  el.formErrorBox.textContent = message;
  el.formErrorBox.classList.remove('hidden');
}

function openCreateModal() {
  state.editingTicketId = null;
  el.ticketIdField.value = '';
  el.ticketForm.reset();
  el.priorityInput.value = 'medium';
  el.statusInput.value = 'open';
  el.ticketFormTitle.textContent = 'Create New Ticket';
  el.ticketFormSubtitle.textContent = 'Submit a new support ticket to the Node.js API.';
  el.submitFormBtn.textContent = 'Create Ticket';
  showFormError('');
  el.ticketFormModal.classList.remove('hidden');
  el.titleInput.focus();
}

async function openEditModal(ticketId) {
  showFormError('');
  let ticket = state.tickets.find((t) => t.id === ticketId);

  try {
    ticket = await apiRequest(`/tickets/${ticketId}`);
  } catch (error) {
    if (!ticket) {
      showToast(error.message, 'error');
      return;
    }
  }

  state.editingTicketId = ticket.id;
  el.ticketIdField.value = String(ticket.id);
  el.titleInput.value = ticket.title || '';
  el.categoryInput.value = ticket.category || '';
  el.assignedToInput.value = ticket.assignedTo || '';
  el.priorityInput.value = ticket.priority || 'medium';
  el.statusInput.value = ticket.status || 'open';
  el.descriptionInput.value = ticket.description || '';

  el.ticketFormTitle.textContent = `Edit Ticket #${ticket.id}`;
  el.ticketFormSubtitle.textContent = 'Update all ticket fields via PUT /tickets/:id.';
  el.submitFormBtn.textContent = 'Save Changes';
  el.ticketFormModal.classList.remove('hidden');
  el.titleInput.focus();
}

function closeFormModal() {
  el.ticketFormModal.classList.add('hidden');
  state.editingTicketId = null;
  showFormError('');
}

async function handleFormSubmit(event) {
  event.preventDefault();
  showFormError('');

  const payload = {
    title: el.titleInput.value.trim(),
    category: el.categoryInput.value.trim(),
    assignedTo: el.assignedToInput.value.trim(),
    priority: el.priorityInput.value,
    status: el.statusInput.value,
    description: el.descriptionInput.value.trim(),
  };

  if (!payload.title || !payload.category || !payload.assignedTo || !payload.description) {
    showFormError('Please fill in Title, Category, Assigned To, and Description.');
    return;
  }

  const isEditing = Boolean(state.editingTicketId);
  el.submitFormBtn.disabled = true;
  el.submitFormBtn.textContent = isEditing ? 'Saving...' : 'Creating...';

  try {
    if (isEditing) {
      const result = await apiRequest(`/tickets/${state.editingTicketId}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      showToast(result.message || `Ticket #${state.editingTicketId} updated`);
    } else {
      const result = await apiRequest('/tickets', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      showToast(result.message || 'Ticket created successfully');
    }

    closeFormModal();
    await loadDashboardData();
  } catch (error) {
    showFormError(error.message);
    if (error.isNetworkError) {
      setConnectionStatus(false, error.message);
    }
  } finally {
    el.submitFormBtn.disabled = false;
    el.submitFormBtn.textContent = isEditing ? 'Save Changes' : 'Create Ticket';
  }
}

// View Ticket Modal
async function openViewModal(ticketId) {
  try {
    const ticket = await apiRequest(`/tickets/${ticketId}`);
    state.viewingTicketId = ticket.id;

    el.viewTicketIdBadge.textContent = `#${ticket.id}`;
    el.viewTicketTitle.textContent = ticket.title;
    el.viewTicketCategory.textContent = ticket.category;
    el.viewTicketAssignedTo.textContent = ticket.assignedTo;
    el.viewTicketDescription.textContent = ticket.description;
    el.quickStatusSelect.value = ticket.status;

    const statusLabel = STATUS_LABELS[ticket.status] || ticket.status;
    const priorityLabel = PRIORITY_LABELS[ticket.priority] || ticket.priority;

    el.viewTicketStatus.innerHTML = `
      <span class="badge badge-status-${escapeHtml(ticket.status)}">${escapeHtml(statusLabel)}</span>
    `;
    el.viewTicketPriority.innerHTML = `
      <span class="badge badge-prio-${escapeHtml(ticket.priority)}">${escapeHtml(priorityLabel)}</span>
    `;

    el.viewTicketModal.classList.remove('hidden');
  } catch (error) {
    showToast(error.message, 'error');
    if (error.status === 404) {
      loadDashboardData();
    }
  }
}

function closeViewModal() {
  el.viewTicketModal.classList.add('hidden');
  state.viewingTicketId = null;
}

async function handleQuickStatusSave() {
  if (!state.viewingTicketId) return;
  const newStatus = el.quickStatusSelect.value;

  el.saveQuickStatusBtn.disabled = true;
  el.saveQuickStatusBtn.textContent = 'Updating...';

  try {
    const result = await apiRequest(`/tickets/${state.viewingTicketId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: newStatus }),
    });
    const updated = result.ticket;
    const statusLabel = STATUS_LABELS[updated.status] || updated.status;

    el.viewTicketStatus.innerHTML = `
      <span class="badge badge-status-${escapeHtml(updated.status)}">${escapeHtml(statusLabel)}</span>
    `;

    showToast(result.message || `Ticket #${state.viewingTicketId} status updated`);
    await loadDashboardData();
  } catch (error) {
    showToast(error.message, 'error');
  } finally {
    el.saveQuickStatusBtn.disabled = false;
    el.saveQuickStatusBtn.textContent = 'Update Status';
  }
}

// Delete Modal
function openDeleteModal(ticketId) {
  const ticket = state.tickets.find((t) => t.id === ticketId);
  state.deletingTicketId = ticketId;
  el.deleteConfirmText.textContent = ticket
    ? `Are you sure you want to permanently delete ticket #${ticket.id} ("${ticket.title}")?`
    : `Are you sure you want to permanently delete ticket #${ticketId}?`;
  el.deleteConfirmModal.classList.remove('hidden');
}

function closeDeleteModal() {
  el.deleteConfirmModal.classList.add('hidden');
  state.deletingTicketId = null;
}

async function confirmDeleteTicket() {
  if (!state.deletingTicketId) return;
  const targetId = state.deletingTicketId;

  el.confirmDeleteBtn.disabled = true;
  el.confirmDeleteBtn.textContent = 'Deleting...';

  try {
    const result = await apiRequest(`/tickets/${targetId}`, {
      method: 'DELETE',
    });
    closeDeleteModal();
    if (state.viewingTicketId === targetId) {
      closeViewModal();
    }
    showToast(result.message || `Ticket #${targetId} deleted`);
    await loadDashboardData();
  } catch (error) {
    showToast(error.message, 'error');
    if (error.status === 404) {
      closeDeleteModal();
      loadDashboardData();
    }
  } finally {
    el.confirmDeleteBtn.disabled = false;
    el.confirmDeleteBtn.textContent = 'Delete Ticket';
  }
}

function resetAllFilters() {
  state.filters = { status: '', priority: '', category: '', search: '' };
  el.searchInput.value = '';
  el.statusFilter.value = '';
  el.priorityFilter.value = '';
  el.categoryFilter.value = '';
  refreshTicketsOnly();
}

// Event Listeners
function bindEvents() {
  el.openSidebarBtn.addEventListener('click', openMobileSidebar);
  el.closeSidebarBtn.addEventListener('click', closeMobileSidebar);
  el.sidebarOverlay.addEventListener('click', closeMobileSidebar);

  el.navItems.forEach((btn) => {
    btn.addEventListener('click', () => setActiveNav(btn.dataset.nav));
  });

  el.kpiCards.forEach((card) => {
    card.addEventListener('click', () => {
      const status = card.dataset.cardFilter;
      state.filters.status = status;
      el.statusFilter.value = status;
      refreshTicketsOnly();
    });
  });

  el.highPriorityList.addEventListener('click', (event) => {
    const chip = event.target.closest('[data-view-id]');
    if (!chip) return;
    openViewModal(Number(chip.dataset.viewId));
  });

  el.refreshBtn.addEventListener('click', loadDashboardData);
  el.retryConnectionBtn.addEventListener('click', loadDashboardData);

  el.newTicketBtn.addEventListener('click', openCreateModal);
  el.sidebarNewTicketBtn.addEventListener('click', () => {
    closeMobileSidebar();
    openCreateModal();
  });

  // Search & Filters
  el.searchInput.addEventListener('input', (event) => {
    state.filters.search = event.target.value;
    renderTicketTable();
  });

  el.statusFilter.addEventListener('change', (event) => {
    state.filters.status = event.target.value;
    refreshTicketsOnly();
  });

  el.priorityFilter.addEventListener('change', (event) => {
    state.filters.priority = event.target.value;
    refreshTicketsOnly();
  });

  el.categoryFilter.addEventListener(
    'input',
    debounce((event) => {
      state.filters.category = event.target.value;
      refreshTicketsOnly();
    }, 280)
  );

  el.clearFiltersBtn.addEventListener('click', resetAllFilters);

  // Table Row Actions
  el.ticketTableBody.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-action]');
    if (!btn) return;
    const id = Number(btn.dataset.id);
    const action = btn.dataset.action;

    if (action === 'view') openViewModal(id);
    if (action === 'edit') openEditModal(id);
    if (action === 'delete') openDeleteModal(id);
  });

  // Form Modal
  el.ticketForm.addEventListener('submit', handleFormSubmit);
  el.closeFormModalBtn.addEventListener('click', closeFormModal);
  el.cancelFormBtn.addEventListener('click', closeFormModal);
  el.ticketFormModal.addEventListener('click', (event) => {
    if (event.target === el.ticketFormModal) closeFormModal();
  });

  // View Modal
  el.closeViewModalBtn.addEventListener('click', closeViewModal);
  el.closeViewFooterBtn.addEventListener('click', closeViewModal);
  el.saveQuickStatusBtn.addEventListener('click', handleQuickStatusSave);
  el.viewEditBtn.addEventListener('click', () => {
    const id = state.viewingTicketId;
    closeViewModal();
    if (id) openEditModal(id);
  });
  el.viewDeleteBtn.addEventListener('click', () => {
    const id = state.viewingTicketId;
    if (id) openDeleteModal(id);
  });
  el.viewTicketModal.addEventListener('click', (event) => {
    if (event.target === el.viewTicketModal) closeViewModal();
  });

  // Delete Modal
  el.closeDeleteModalBtn.addEventListener('click', closeDeleteModal);
  el.cancelDeleteBtn.addEventListener('click', closeDeleteModal);
  el.confirmDeleteBtn.addEventListener('click', confirmDeleteTicket);
  el.deleteConfirmModal.addEventListener('click', (event) => {
    if (event.target === el.deleteConfirmModal) closeDeleteModal();
  });

  // Escape key closes active modal or drawer
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (!el.deleteConfirmModal.classList.contains('hidden')) {
      closeDeleteModal();
    } else if (!el.ticketFormModal.classList.contains('hidden')) {
      closeFormModal();
    } else if (!el.viewTicketModal.classList.contains('hidden')) {
      closeViewModal();
    } else {
      closeMobileSidebar();
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  bindEvents();
  loadDashboardData();
});
