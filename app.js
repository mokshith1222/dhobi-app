// =========================================================
// DhobiCalc - Application Logic (Vanilla ES6 JavaScript)
// Features: State management, LocalStorage, PWA, Custom Items
// =========================================================

// --- Default Laundry Rates ---
const DEFAULT_RATES = {
  "Shirt": { wash_iron: 20, iron_only: 10, dry_clean: 60, isCustom: false, icon: "👕" },
  "Pant": { wash_iron: 20, iron_only: 10, dry_clean: 60, isCustom: false, icon: "👖" },
  "Dhoti": { wash_iron: 25, iron_only: 15, dry_clean: 70, isCustom: false, icon: "🧣" },
  "Dress": { wash_iron: 35, iron_only: 20, dry_clean: 100, isCustom: false, icon: "👗" },
  "Saree": { wash_iron: 50, iron_only: 30, dry_clean: 120, isCustom: false, icon: "🥻" },
  "Jacket": { wash_iron: 60, iron_only: 40, dry_clean: 150, isCustom: false, icon: "🧥" }
};

// --- App State ---
let state = {
  rates: {},
  cart: [],
  orders: [],
  theme: 'dark',
  activeTab: 'calculator'
};

// --- DOM References ---
const DOM = {
  themeToggle: document.getElementById('theme-toggle'),
  sunIcon: document.querySelector('.sun-icon'),
  moonIcon: document.querySelector('.moon-icon'),
  tabBtns: document.querySelectorAll('.tab-btn'),
  tabPanels: document.querySelectorAll('.tab-panel'),
  clothesGrid: document.getElementById('clothes-grid'),
  cartTbody: document.getElementById('cart-tbody'),
  summarySubtotal: document.getElementById('summary-subtotal'),
  summaryGrandTotal: document.getElementById('summary-grand-total'),
  discountInput: document.getElementById('discount-input'),
  discountType: document.getElementById('discount-type'),
  custName: document.getElementById('cust-name'),
  custPhone: document.getElementById('cust-phone'),
  orderDate: document.getElementById('order-date'),
  deliveryDate: document.getElementById('delivery-date'),
  orderNotes: document.getElementById('order-notes'),
  resetBillBtn: document.getElementById('reset-bill-btn'),
  savePrintBtn: document.getElementById('save-print-btn'),
  orderCountBadge: document.getElementById('order-count-badge'),
  
  // Orders Ledger
  ordersTbody: document.getElementById('orders-tbody'),
  orderSearch: document.getElementById('order-search'),
  statusFilter: document.getElementById('status-filter'),
  
  // Settings
  ratesSettingsTbody: document.getElementById('rates-settings-tbody'),
  resetRatesBtn: document.getElementById('reset-rates-btn'),
  clearDatabaseBtn: document.getElementById('clear-database-btn'),
  diagPwaStatus: document.getElementById('diag-pwa-status'),
  diagSwStatus: document.getElementById('diag-sw-status'),
  diagStorageSize: document.getElementById('diag-storage-size'),
  diagItemList: document.getElementById('diag-item-list'),
  
  // Custom Item Modal
  customItemModal: document.getElementById('custom-item-modal'),
  openCustomItemModal: document.getElementById('open-custom-item-modal'),
  closeCustomItemModal: document.getElementById('close-custom-item-modal'),
  customItemForm: document.getElementById('custom-item-form'),
  cancelCustomItemBtn: document.getElementById('cancel-custom-item-btn'),
  
  // Receipt Preview Modal
  invoiceModal: document.getElementById('invoice-modal'),
  closeInvoiceModal: document.getElementById('close-invoice-modal'),
  printInvoiceBtn: document.getElementById('print-invoice-btn'),
  invoiceRenderTarget: document.getElementById('invoice-render-target'),
  printInvoiceLayout: document.getElementById('print-invoice-layout'),
  
  // PWA Install Button
  installBtn: document.getElementById('install-btn'),

  // Mobile Usability Selectors
  showItemsBtn: document.getElementById('show-items-btn'),
  showBillBtn: document.getElementById('show-bill-btn'),
  mobileCartBadge: document.getElementById('mobile-cart-badge'),
  clothesSearch: document.getElementById('clothes-search'),
  calculatorGrid: document.querySelector('.calculator-grid'),
  floatingCartBtn: document.getElementById('floating-cart-btn'),
  floatingCartBadge: document.getElementById('floating-cart-badge')
};

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
  loadData();
  setupTheme();
  setupDates();
  setupEventListeners();
  renderAll();
  registerServiceWorker();
});

// --- Theme Management ---
function setupTheme() {
  const savedTheme = localStorage.getItem('theme') || 'dark';
  setTheme(savedTheme);
}

function setTheme(theme) {
  state.theme = theme;
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('theme', theme);
  
  if (theme === 'dark') {
    DOM.sunIcon.style.display = 'block';
    DOM.moonIcon.style.display = 'none';
  } else {
    DOM.sunIcon.style.display = 'none';
    DOM.moonIcon.style.display = 'block';
  }
}

// --- Date Inputs Initialization ---
function setupDates() {
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 2); // default expected delivery in 2 days

  DOM.orderDate.value = formatDateString(today);
  DOM.deliveryDate.value = formatDateString(tomorrow);
}

function formatDateString(dateObj) {
  const yyyy = dateObj.getFullYear();
  let mm = dateObj.getMonth() + 1;
  let dd = dateObj.getDate();
  if (dd < 10) dd = '0' + dd;
  if (mm < 10) mm = '0' + mm;
  return `${yyyy}-${mm}-${dd}`;
}

// --- LocalStorage Loader / Sync ---
function loadData() {
  // Load Rates
  const storedRates = localStorage.getItem('laundro_rates');
  if (storedRates) {
    state.rates = JSON.parse(storedRates);
  } else {
    state.rates = { ...DEFAULT_RATES };
    localStorage.setItem('laundro_rates', JSON.stringify(state.rates));
  }

  // Load Orders
  const storedOrders = localStorage.getItem('laundro_orders');
  if (storedOrders) {
    state.orders = JSON.parse(storedOrders);
  } else {
    state.orders = [];
  }

  // Load Active Cart (if left unfinished)
  const storedCart = localStorage.getItem('laundro_cart');
  if (storedCart) {
    state.cart = JSON.parse(storedCart);
  }
}

function saveData() {
  localStorage.setItem('laundro_rates', JSON.stringify(state.rates));
  localStorage.setItem('laundro_orders', JSON.stringify(state.orders));
  localStorage.setItem('laundro_cart', JSON.stringify(state.cart));
}

// --- Event Listeners Setup ---
function setupEventListeners() {
  // Theme Toggle Click
  DOM.themeToggle.addEventListener('click', () => {
    setTheme(state.theme === 'dark' ? 'light' : 'dark');
  });

  // Navigation Tab Switching
  DOM.tabBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      const tabId = btn.getAttribute('data-tab');
      switchTab(tabId);
    });
  });

  // Discount Recalculation
  DOM.discountInput.addEventListener('input', calculateTotal);
  DOM.discountType.addEventListener('change', calculateTotal);

  // Clear / Reset Calculator Bill
  DOM.resetBillBtn.addEventListener('click', clearCalculator);

  // Save Order & Print Action
  DOM.savePrintBtn.addEventListener('click', handleSaveAndPrintOrder);

  // Custom Item Modal Controls
  DOM.openCustomItemModal.addEventListener('click', () => showModal(DOM.customItemModal));
  DOM.closeCustomItemModal.addEventListener('click', () => hideModal(DOM.customItemModal));
  DOM.cancelCustomItemBtn.addEventListener('click', () => hideModal(DOM.customItemModal));
  
  DOM.customItemForm.addEventListener('submit', (e) => {
    e.preventDefault();
    handleCreateCustomItem();
  });

  // Invoice Modal Print Action
  DOM.printInvoiceBtn.addEventListener('click', () => {
    window.print();
  });
  DOM.closeInvoiceModal.addEventListener('click', () => hideModal(DOM.invoiceModal));

  // Settings Actions
  DOM.resetRatesBtn.addEventListener('click', handleResetRates);
  DOM.clearDatabaseBtn.addEventListener('click', handleClearAllData);

  // Orders Filter and Search
  DOM.orderSearch.addEventListener('input', renderOrdersHistory);
  DOM.statusFilter.addEventListener('change', renderOrdersHistory);

  // Mobile Calculator Sub-tab switches
  DOM.showItemsBtn.addEventListener('click', () => switchMobileCalcView('items'));
  DOM.showBillBtn.addEventListener('click', () => switchMobileCalcView('bill'));
  DOM.floatingCartBtn.addEventListener('click', () => switchMobileCalcView('bill'));

  // Clothes Real-time Search
  DOM.clothesSearch.addEventListener('input', renderClothesGrid);

  // Dynamic resize handler for mobile elements check
  window.addEventListener('resize', updateMobileComponentsDisplay);
}

// --- Navigation Tabs ---
function switchTab(tabId) {
  state.activeTab = tabId;
  
  // Toggle buttons active state
  DOM.tabBtns.forEach(btn => {
    if (btn.getAttribute('data-tab') === tabId) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });

  // Toggle visible panels
  DOM.tabPanels.forEach(panel => {
    if (panel.id === `tab-${tabId}`) {
      panel.classList.add('active');
    } else {
      panel.classList.remove('active');
    }
  });

  renderAll();
}

// --- Modal Helper Functions ---
function showModal(modalEl) {
  modalEl.style.display = 'flex';
  document.body.style.overflow = 'hidden'; // prevent scrolling behind modal
}

function hideModal(modalEl) {
  modalEl.style.display = 'none';
  document.body.style.overflow = 'auto';
}

// --- Render Controller ---
function renderAll() {
  if (state.activeTab === 'calculator') {
    renderClothesGrid();
    renderCart();
  } else if (state.activeTab === 'orders') {
    renderOrdersHistory();
  } else if (state.activeTab === 'settings') {
    renderRatesSettings();
    renderDiagnostics();
  }
  
  // Keep badges updated
  DOM.orderCountBadge.textContent = state.orders.filter(o => o.status !== 'delivered').length;
  updateMobileComponentsDisplay();
}

// --- Render: Clothes Grid (Calculator Tab) ---
function renderClothesGrid() {
  DOM.clothesGrid.innerHTML = '';
  const searchQuery = DOM.clothesSearch ? DOM.clothesSearch.value.toLowerCase().trim() : '';
  
  Object.keys(state.rates).forEach(itemName => {
    // Search filter comparison
    if (searchQuery && !itemName.toLowerCase().includes(searchQuery)) {
      return; // skip rendering if it doesn't match the search
    }
    
    const item = state.rates[itemName];
    const card = document.createElement('div');
    card.className = 'clothes-card';
    
    // Check if any service of this item is active in the cart to set dynamic highlights
    const isWashActive = state.cart.some(i => i.name === itemName && i.service === 'wash_iron');
    const isIronActive = state.cart.some(i => i.name === itemName && i.service === 'iron_only');
    const isDryActive = state.cart.some(i => i.name === itemName && i.service === 'dry_clean');

    card.innerHTML = `
      <div class="clothes-card-header">
        <div class="item-icon-wrapper">${item.icon || '👕'}</div>
        <div class="item-meta">
          <h3>${itemName}</h3>
          <p>${item.isCustom ? 'Custom clothing item' : 'Standard Rate Item'}</p>
        </div>
        ${item.isCustom ? `
          <button class="delete-custom-item-btn" title="Delete Item permanently" onclick="event.stopPropagation(); handleDeleteCustomItem('${itemName}')">
            <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="3 6 5 6 21 6"></polyline>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
            </svg>
          </button>
        ` : ''}
      </div>
      
      <div class="service-actions-grid">
        <button class="service-btn ${isWashActive ? 'active' : ''}" onclick="handleAddCartItem('${itemName}', 'wash_iron')">
          <span class="service-name">Wash & Iron</span>
          <span class="service-price">₹${item.wash_iron}</span>
        </button>
        <button class="service-btn ${isIronActive ? 'active' : ''}" onclick="handleAddCartItem('${itemName}', 'iron_only')">
          <span class="service-name">Iron Only</span>
          <span class="service-price">₹${item.iron_only}</span>
        </button>
        <button class="service-btn ${isDryActive ? 'active' : ''}" onclick="handleAddCartItem('${itemName}', 'dry_clean')">
          <span class="service-name">Dry Clean</span>
          <span class="service-price">₹${item.dry_clean}</span>
        </button>
      </div>
    `;
    DOM.clothesGrid.appendChild(card);
  });
}

// --- Render: Billing Cart Side Panel ---
function renderCart() {
  const tbody = DOM.cartTbody;
  tbody.innerHTML = '';
  
  if (state.cart.length === 0) {
    // Show empty cart state
    tbody.innerHTML = `
      <tr class="empty-cart-row">
        <td colspan="5" class="text-center text-muted">
          <div class="empty-state">
            <svg viewBox="0 0 24 24" width="48" height="48" stroke="var(--text-muted)" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="9" cy="21" r="1"></circle>
              <circle cx="20" cy="21" r="1"></circle>
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
            </svg>
            <p>No items added yet. Click on any service in the clothes cards to add them.</p>
          </div>
        </td>
      </tr>
    `;
    calculateTotal();
    updateMobileComponentsDisplay();
    return;
  }

  state.cart.forEach((cartItem, index) => {
    const tr = document.createElement('tr');
    tr.className = 'animate-slide-up';
    
    // Service readable display label
    let serviceLabel = "Wash & Iron";
    if (cartItem.service === 'iron_only') serviceLabel = "Iron Only";
    else if (cartItem.service === 'dry_clean') serviceLabel = "Dry Clean";
    
    const rowTotal = cartItem.rate * cartItem.quantity;
    
    tr.innerHTML = `
      <td>
        <div class="cart-item-name">${cartItem.name}</div>
        <div class="cart-item-service">${serviceLabel}</div>
      </td>
      <td class="text-center font-heading">₹${cartItem.rate}</td>
      <td class="text-center">
        <div class="quantity-control">
          <button class="qty-btn" onclick="handleQtyChange('${cartItem.id}', -1)">-</button>
          <input type="number" class="qty-input" value="${cartItem.quantity}" onchange="handleDirectQtyInput('${cartItem.id}', this.value)">
          <button class="qty-btn" onclick="handleQtyChange('${cartItem.id}', 1)">+</button>
        </div>
      </td>
      <td class="text-right font-heading" style="font-weight: 700;">₹${rowTotal.toFixed(2)}</td>
      <td class="text-center">
        <button class="delete-cart-item" onclick="handleRemoveCartItem('${cartItem.id}')">
          <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
      </td>
    `;
    tbody.appendChild(tr);
  });
  
  calculateTotal();
  updateMobileComponentsDisplay();
}

// --- Cart Actions ---
window.handleAddCartItem = function(itemName, serviceType) {
  const rateItem = state.rates[itemName];
  if (!rateItem) return;
  
  const unitRate = rateItem[serviceType] || 0;
  const itemId = `${itemName}_${serviceType}`;
  
  const existingCartIndex = state.cart.findIndex(i => i.id === itemId);
  if (existingCartIndex > -1) {
    state.cart[existingCartIndex].quantity += 1;
  } else {
    state.cart.push({
      id: itemId,
      name: itemName,
      service: serviceType,
      rate: unitRate,
      quantity: 1
    });
  }
  
  saveData();
  renderAll();
};

window.handleQtyChange = function(itemId, amount) {
  const itemIndex = state.cart.findIndex(i => i.id === itemId);
  if (itemIndex > -1) {
    state.cart[itemIndex].quantity += amount;
    if (state.cart[itemIndex].quantity <= 0) {
      state.cart.splice(itemIndex, 1);
    }
    saveData();
    renderAll();
  }
};

window.handleDirectQtyInput = function(itemId, value) {
  const parsed = parseInt(value);
  const itemIndex = state.cart.findIndex(i => i.id === itemId);
  if (itemIndex > -1) {
    if (isNaN(parsed) || parsed <= 0) {
      state.cart.splice(itemIndex, 1);
    } else {
      state.cart[itemIndex].quantity = parsed;
    }
    saveData();
    renderAll();
  }
};

window.handleRemoveCartItem = function(itemId) {
  state.cart = state.cart.filter(i => i.id !== itemId);
  saveData();
  renderAll();
};

// --- Math & Cost Calculation ---
function calculateTotal() {
  let subtotal = 0;
  state.cart.forEach(i => {
    subtotal += i.rate * i.quantity;
  });
  
  DOM.summarySubtotal.textContent = `₹${subtotal.toFixed(2)}`;
  
  const discountVal = parseFloat(DOM.discountInput.value) || 0;
  const type = DOM.discountType.value;
  let discountDeduction = 0;
  
  if (type === 'percent') {
    discountDeduction = (subtotal * discountVal) / 100;
  } else {
    discountDeduction = discountVal;
  }
  
  let grandTotal = subtotal - discountDeduction;
  if (grandTotal < 0) grandTotal = 0;
  
  DOM.summaryGrandTotal.textContent = `₹${grandTotal.toFixed(2)}`;
}

// --- Reset Calculator ---
function clearCalculator() {
  state.cart = [];
  DOM.custName.value = '';
  DOM.custPhone.value = '';
  DOM.orderNotes.value = '';
  DOM.discountInput.value = '0';
  setupDates();
  saveData();
  renderAll();
}

// --- Custom Items Manager ---
function handleCreateCustomItem() {
  const name = document.getElementById('custom-item-name').value.trim();
  const washPrice = parseFloat(document.getElementById('custom-wash-iron').value) || 0;
  const ironPrice = parseFloat(document.getElementById('custom-iron-only').value) || 0;
  const dryPrice = parseFloat(document.getElementById('custom-dry-clean').value) || 0;
  
  if (!name) return;
  
  if (state.rates[name]) {
    alert("An item with this name already exists!");
    return;
  }
  
  state.rates[name] = {
    wash_iron: washPrice,
    iron_only: ironPrice,
    dry_clean: dryPrice,
    isCustom: true,
    icon: "🧺"
  };
  
  saveData();
  hideModal(DOM.customItemModal);
  DOM.customItemForm.reset();
  renderAll();
}

window.handleDeleteCustomItem = function(itemName) {
  if (confirm(`Are you sure you want to delete "${itemName}" rate card permanently?`)) {
    // Remove from rates
    delete state.rates[itemName];
    
    // Clean up active cart if this item was in the cart
    state.cart = state.cart.filter(i => i.name !== itemName);
    
    saveData();
    renderAll();
  }
};

// --- Save & Print Order Invoice Flow ---
function handleSaveAndPrintOrder() {
  if (state.cart.length === 0) {
    alert("Please add at least 1 laundry item to save an order.");
    return;
  }
  
  const name = DOM.custName.value.trim() || "Walk-in Customer";
  const phone = DOM.custPhone.value.trim() || "N/A";
  const oDate = DOM.orderDate.value;
  const dDate = DOM.deliveryDate.value;
  const notes = DOM.orderNotes.value.trim() || "";
  
  // Math recalculation
  let subtotal = 0;
  state.cart.forEach(i => { subtotal += i.rate * i.quantity; });
  
  const discountVal = parseFloat(DOM.discountInput.value) || 0;
  const type = DOM.discountType.value;
  let discountDeduction = (type === 'percent') ? (subtotal * discountVal) / 100 : discountVal;
  let grandTotal = subtotal - discountDeduction;
  if (grandTotal < 0) grandTotal = 0;
  
  const orderId = `ORD-${Date.now().toString().slice(-6)}`;
  
  const newOrder = {
    id: orderId,
    customerName: name,
    customerPhone: phone,
    orderDate: oDate,
    deliveryDate: dDate,
    items: [...state.cart],
    subtotal: subtotal,
    discountVal: discountVal,
    discountType: type,
    discountDeduction: discountDeduction,
    grandTotal: grandTotal,
    notes: notes,
    status: 'pending' // pending, ready, delivered
  };
  
  // Store order in ledger
  state.orders.unshift(newOrder);
  saveData();
  
  // Generate & Preview Invoice
  generateInvoiceMarkup(newOrder);
  showModal(DOM.invoiceModal);
  
  // Reset active calculator
  clearCalculator();
}

function generateInvoiceMarkup(order) {
  const discountDisplayStr = order.discountType === 'percent' 
    ? `${order.discountVal}% (₹${order.discountDeduction.toFixed(2)})`
    : `₹${order.discountVal.toFixed(2)}`;
    
  let itemsRows = '';
  order.items.forEach(i => {
    let serviceLabel = "Wash & Iron";
    if (i.service === 'iron_only') serviceLabel = "Iron Only";
    else if (i.service === 'dry_clean') serviceLabel = "Dry Clean";
    
    itemsRows += `
      <tr>
        <td>
          <div style="font-weight:700;">${i.name}</div>
          <div style="font-size:0.75rem; color:#64748b;">${serviceLabel}</div>
        </td>
        <td class="text-center">₹${i.rate}</td>
        <td class="text-center">${i.quantity}</td>
        <td class="text-right" style="font-weight:700;">₹${(i.rate * i.quantity).toFixed(2)}</td>
      </tr>
    `;
  });

  const invoiceHTML = `
    <div class="bill-paper">
      <div class="bill-header">
        <div class="bill-logo-text">
          <h2>DhobiCalc Invoice</h2>
          <p>Fresh & Clean laundry Billing Services</p>
        </div>
      </div>
      
      <div class="bill-info-grid">
        <div class="bill-info-col">
          <p><strong>Order ID:</strong> <span style="font-weight:800; color:#06b6d4;">${order.id}</span></p>
          <p><strong>Customer:</strong> ${order.customerName}</p>
          <p><strong>Contact:</strong> ${order.customerPhone}</p>
        </div>
        <div class="bill-info-col text-right">
          <p><strong>Received:</strong> ${order.orderDate}</p>
          <p><strong>Expected:</strong> ${order.deliveryDate}</p>
          <p><strong>Status:</strong> <span style="text-transform:uppercase; font-weight:700;">${order.status}</span></p>
        </div>
      </div>
      
      <table class="bill-items-table">
        <thead>
          <tr>
            <th>Item & Service Description</th>
            <th class="text-center">Rate</th>
            <th class="text-center">Qty</th>
            <th class="text-right">Total Cost</th>
          </tr>
        </thead>
        <tbody>
          ${itemsRows}
          <tr>
            <td colspan="3" class="text-right" style="border-top: 1px solid #cbd5e1; font-weight:600;">Subtotal:</td>
            <td class="text-right" style="border-top: 1px solid #cbd5e1; font-weight:600;">₹${order.subtotal.toFixed(2)}</td>
          </tr>
          <tr>
            <td colspan="3" class="text-right" style="border-bottom: 1px solid #cbd5e1; font-weight:600;">Discount Deducted:</td>
            <td class="text-right" style="border-bottom: 1px solid #cbd5e1; font-weight:600; color:#dc2626;">- ₹${order.discountDeduction.toFixed(2)} (${discountDisplayStr})</td>
          </tr>
          <tr class="total-row">
            <td colspan="3" class="text-right">Grand Total Cost:</td>
            <td class="text-right">₹${order.grandTotal.toFixed(2)}</td>
          </tr>
        </tbody>
      </table>
      
      ${order.notes ? `
        <div style="background-color:#f8fafc; padding: 0.75rem; border-radius:6px; margin-bottom:1.5rem; border:1px solid #e2e8f0;">
          <strong style="font-size:0.8rem; text-transform:uppercase; color:#475569;">Special Instructions:</strong>
          <p style="margin-top:0.25rem; font-style:italic;">"${order.notes}"</p>
        </div>
      ` : ''}
      
      <div class="bill-footer">
        <p>Thank you for choosing DhobiCalc Services!</p>
        <p>Keep this slip safely for laundry retrieval. T&C Apply.</p>
      </div>
    </div>
  `;
  
  DOM.invoiceRenderTarget.innerHTML = invoiceHTML;
  DOM.printInvoiceLayout.innerHTML = invoiceHTML; // Populates standard system print content
}

// --- Render: Orders History Ledger ---
function renderOrdersHistory() {
  const tbody = DOM.ordersTbody;
  tbody.innerHTML = '';
  
  const searchVal = DOM.orderSearch.value.toLowerCase().trim();
  const filterVal = DOM.statusFilter.value;
  
  const filteredOrders = state.orders.filter(order => {
    // Search match
    const nameMatch = order.customerName.toLowerCase().includes(searchVal);
    const phoneMatch = order.customerPhone.includes(searchVal);
    const searchMatch = nameMatch || phoneMatch || order.id.toLowerCase().includes(searchVal);
    
    // Status match
    const statusMatch = filterVal === 'all' || order.status === filterVal;
    
    return searchMatch && statusMatch;
  });
  
  if (filteredOrders.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="8" class="text-center text-muted" style="padding: 3rem 0;">
          <p>No orders found matching search criteria.</p>
        </td>
      </tr>
    `;
    return;
  }
  
  filteredOrders.forEach(order => {
    const tr = document.createElement('tr');
    
    // count total items in order
    const totalItems = order.items.reduce((total, item) => total + item.quantity, 0);
    
    // Setup status buttons/select
    let statusClass = "status-pending";
    if (order.status === 'ready') statusClass = "status-ready";
    else if (order.status === 'delivered') statusClass = "status-delivered";
    
    tr.innerHTML = `
      <td><span class="order-id-badge">${order.id}</span></td>
      <td><div class="order-cust-name">${order.customerName}</div></td>
      <td>${order.customerPhone}</td>
      <td>
        <div class="order-date-flow">Recv: ${order.orderDate}</div>
        <div class="order-date-flow">Delv: <strong>${order.deliveryDate}</strong></div>
      </td>
      <td class="text-center" style="font-weight:700;">${totalItems}</td>
      <td class="text-right font-heading" style="font-weight:800;">₹${order.grandTotal.toFixed(2)}</td>
      <td class="text-center">
        <select class="status-badge ${statusClass}" style="border:none; cursor:pointer;" onchange="handleUpdateOrderStatus('${order.id}', this.value)">
          <option value="pending" ${order.status === 'pending' ? 'selected' : ''}>Pending</option>
          <option value="ready" ${order.status === 'ready' ? 'selected' : ''}>Ready</option>
          <option value="delivered" ${order.status === 'delivered' ? 'selected' : ''}>Delivered</option>
        </select>
      </td>
      <td class="text-right">
        <div class="order-actions-cell">
          <button class="btn btn-icon btn-sm" onclick="handleReprintOrder('${order.id}')" title="Preview & Print Bill">
            <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="6 9 6 2 18 2 18 9"></polyline>
              <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path>
              <rect x="6" y="14" width="12" height="8"></rect>
            </svg>
          </button>
          <button class="btn btn-icon btn-sm" onclick="handleDeleteOrder('${order.id}')" style="color:var(--danger);" title="Delete Record">
            <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="3 6 5 6 21 6"></polyline>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
            </svg>
          </button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

window.handleUpdateOrderStatus = function(orderId, newStatus) {
  const index = state.orders.findIndex(o => o.id === orderId);
  if (index > -1) {
    state.orders[index].status = newStatus;
    saveData();
    renderAll();
  }
};

window.handleReprintOrder = function(orderId) {
  const order = state.orders.find(o => o.id === orderId);
  if (order) {
    generateInvoiceMarkup(order);
    showModal(DOM.invoiceModal);
  }
};

window.handleDeleteOrder = function(orderId) {
  if (confirm(`Delete Order record "${orderId}" permanently?`)) {
    state.orders = state.orders.filter(o => o.id !== orderId);
    saveData();
    renderAll();
  }
};

// --- Render: Settings & Pricing Rates Manager ---
function renderRatesSettings() {
  const tbody = DOM.ratesSettingsTbody;
  tbody.innerHTML = '';
  
  Object.keys(state.rates).forEach(itemName => {
    const item = state.rates[itemName];
    const tr = document.createElement('tr');
    
    tr.innerHTML = `
      <td>
        <div class="rate-item-name">
          <span>${item.icon || '👕'}</span>
          <span>${itemName}</span>
        </div>
      </td>
      <td>
        <input type="number" min="0" value="${item.wash_iron}" onchange="handleRateConfigChange('${itemName}', 'wash_iron', this.value)">
      </td>
      <td>
        <input type="number" min="0" value="${item.iron_only}" onchange="handleRateConfigChange('${itemName}', 'iron_only', this.value)">
      </td>
      <td>
        <input type="number" min="0" value="${item.dry_clean}" onchange="handleRateConfigChange('${itemName}', 'dry_clean', this.value)">
      </td>
      <td class="text-center">
        ${item.isCustom ? `
          <button class="btn btn-danger btn-sm" onclick="handleDeleteCustomItem('${itemName}')">Delete</button>
        ` : `<span class="text-muted" style="font-size:0.75rem;">Standard</span>`}
      </td>
    `;
    tbody.appendChild(tr);
  });
}

window.handleRateConfigChange = function(itemName, serviceType, newValue) {
  const rate = parseFloat(newValue) || 0;
  if (state.rates[itemName]) {
    state.rates[itemName][serviceType] = rate;
    
    // Also update current cart rates if this item/service combination exists in cart
    const cartId = `${itemName}_${serviceType}`;
    const cartIndex = state.cart.findIndex(i => i.id === cartId);
    if (cartIndex > -1) {
      state.cart[cartIndex].rate = rate;
    }
    
    saveData();
    renderAll();
  }
};

function handleResetRates() {
  if (confirm("Restore all rates to defaults? Custom clothing items will be preserved but their standard rates reset.")) {
    // Reset standard rates, retain custom ones but default their values to 0 if not previously loaded
    const currentCustoms = {};
    Object.keys(state.rates).forEach(k => {
      if (state.rates[k].isCustom) {
        currentCustoms[k] = state.rates[k];
      }
    });
    
    state.rates = { ...DEFAULT_RATES, ...currentCustoms };
    saveData();
    renderAll();
  }
}

function handleClearAllData() {
  if (confirm("🚨 CRITICAL WARNING! This will clear all customer order histories, logs, custom clothing rates, and settings. This cannot be undone! Are you absolutely sure?")) {
    localStorage.clear();
    state.rates = { ...DEFAULT_RATES };
    state.cart = [];
    state.orders = [];
    state.theme = 'dark';
    setupTheme();
    setupDates();
    saveData();
    switchTab('calculator');
  }
}

// --- Render: System Diagnostics Settings Card ---
function renderDiagnostics() {
  // Database Size Calculation
  let totalBytes = 0;
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    const value = localStorage.getItem(key);
    totalBytes += key.length + value.length;
  }
  const kb = totalBytes / 1024;
  DOM.diagStorageSize.textContent = `${kb.toFixed(2)} KB`;
  
  // Chip items preview
  DOM.diagItemList.innerHTML = '';
  Object.keys(state.rates).forEach(name => {
    const chip = document.createElement('span');
    chip.className = 'chip';
    chip.textContent = `${state.rates[name].icon || '🧺'} ${name}`;
    DOM.diagItemList.appendChild(chip);
  });
}

// --- PWA Support & Service Worker Registration ---
let deferredPrompt;

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js')
      .then(reg => {
        DOM.diagSwStatus.textContent = "Registered & Active";
        DOM.diagSwStatus.className = "status-badge status-delivered";
        console.log("Service Worker registered successfully.", reg);
      })
      .catch(err => {
        DOM.diagSwStatus.textContent = "Failed/Inactive";
        DOM.diagSwStatus.className = "status-badge status-pending";
        console.error("Service Worker registration failed.", err);
      });
  } else {
    DOM.diagSwStatus.textContent = "Not Supported by Browser";
    DOM.diagSwStatus.className = "status-badge status-pending";
  }

  // Handle installation event
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    
    // Show download/install button
    DOM.installBtn.style.display = 'inline-flex';
    DOM.diagPwaStatus.textContent = "Install Available (Download App)";
    DOM.diagPwaStatus.className = "status-badge status-ready";
  });

  DOM.installBtn.addEventListener('click', () => {
    if (!deferredPrompt) return;
    
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then((choiceResult) => {
      if (choiceResult.outcome === 'accepted') {
        console.log('User accepted the install prompt');
        DOM.installBtn.style.display = 'none';
        DOM.diagPwaStatus.textContent = "Installed / Stands-Alone";
        DOM.diagPwaStatus.className = "status-badge status-delivered";
      } else {
        console.log('User dismissed the install prompt');
      }
      deferredPrompt = null;
    });
  });

  window.addEventListener('appinstalled', () => {
    console.log('DhobiCalc PWA installed successfully.');
    DOM.installBtn.style.display = 'none';
    DOM.diagPwaStatus.textContent = "Installed / Stands-Alone";
    DOM.diagPwaStatus.className = "status-badge status-delivered";
  });
}

// --- Mobile Navigation Usability Helpers ---
function switchMobileCalcView(view) {
  if (!DOM.calculatorGrid) return;
  
  if (view === 'items') {
    DOM.calculatorGrid.classList.add('show-items-view');
    DOM.calculatorGrid.classList.remove('show-bill-view');
    DOM.showItemsBtn.classList.add('active');
    DOM.showBillBtn.classList.remove('active');
  } else {
    DOM.calculatorGrid.classList.remove('show-items-view');
    DOM.calculatorGrid.classList.add('show-bill-view');
    DOM.showItemsBtn.classList.remove('active');
    DOM.showBillBtn.classList.add('active');
  }
}

function updateMobileComponentsDisplay() {
  const isMobile = window.innerWidth <= 1100;
  const cartCount = state.cart.reduce((total, i) => total + i.quantity, 0);
  
  // Update badges
  if (DOM.mobileCartBadge) {
    if (cartCount > 0) {
      DOM.mobileCartBadge.textContent = cartCount;
      DOM.mobileCartBadge.style.display = 'inline-flex';
    } else {
      DOM.mobileCartBadge.style.display = 'none';
    }
  }

  if (DOM.floatingCartBadge) {
    DOM.floatingCartBadge.textContent = cartCount;
  }
  
  // Show / Hide Floating Cart Button based on mobile check & items count
  if (DOM.floatingCartBtn) {
    if (isMobile && cartCount > 0 && state.activeTab === 'calculator') {
      DOM.floatingCartBtn.style.display = 'flex';
    } else {
      DOM.floatingCartBtn.style.display = 'none';
    }
  }
}
