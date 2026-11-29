'use strict';

(function () {
  const WHATSAPP_PHONE = '79620008888';

  const SERVICE_CATALOG = {
    cleaning: [
      { name: 'Поддерживающая уборка', mode: 'area', rate: 75, minPrice: 2500 },
      { name: 'Генеральная уборка', mode: 'area', rate: 120, minPrice: 4500 },
      { name: 'Уборка после ремонта', mode: 'area', rate: 150, minPrice: 5500 },
      { name: 'Офисы и ХАССП для бизнеса', mode: 'quote', text: 'Индивидуальное КП' },
      { name: 'Химчистка мебели и стирка', mode: 'fixed', price: 1800 }
    ],
    equipment: [
      { name: 'Подметальная машина EVOline SWM 1000 (29 990 ₽)', mode: 'fixed', price: 29990 },
      { name: 'Поломоечная машина EVOline SDB 430 (135 990 ₽)', mode: 'fixed', price: 135990 },
      { name: 'Поломоечная машина EVOline SDB 530 T (199 990 ₽)', mode: 'fixed', price: 199990 },
      { name: 'Подбор профхимии и инвентаря', mode: 'quote', text: 'Подбор под объект' }
    ],
    school: [
      { name: 'Курс для клинеров и технологов', mode: 'quote', text: 'Запись на поток' },
      { name: 'Запуск и развитие клинингового бизнеса', mode: 'quote', text: 'Программа М. Решетниковой' },
      { name: 'Обучение персонала по стандартам ХАССП', mode: 'quote', text: 'Корпоративный формат' }
    ]
  };

  const tabButtons = document.querySelectorAll('.tab-btn');
  const tabPanels = document.querySelectorAll('.tab-panel');
  const entryChips = document.querySelectorAll('.entry-chip');
  const prefillButtons = document.querySelectorAll('[data-prefill]');

  const directionSelect = document.getElementById('direction-select');
  const serviceSelect = document.getElementById('service-select');
  const areaRow = document.getElementById('area-row');
  const areaInput = document.getElementById('area-input');
  const timeSelect = document.getElementById('time-select');
  const nameInput = document.getElementById('name-input');
  const phoneInput = document.getElementById('phone-input');
  const commentInput = document.getElementById('comment-input');
  const honeypotInput = document.getElementById('website-url');
  const consentCheckbox = document.getElementById('consent-checkbox');

  const estimateValue = document.getElementById('estimate-value');
  const estimateHint = document.getElementById('estimate-hint');
  const bookingForm = document.getElementById('booking-form');
  const bookingSuccess = document.getElementById('booking-success');
  const successSummary = document.getElementById('success-summary');
  const whatsappSendLink = document.getElementById('whatsapp-send-link');
  const resetBookingBtn = document.getElementById('reset-booking-btn');

  const nameError = document.getElementById('name-error');
  const phoneError = document.getElementById('phone-error');
  const consentError = document.getElementById('consent-error');

  let lastSubmitTs = 0;

  function formatRub(amount) {
    return new Intl.NumberFormat('ru-RU').format(amount) + ' ₽';
  }

  function switchTab(tabKey) {
    if (!SERVICE_CATALOG[tabKey]) return;

    tabButtons.forEach((btn) => {
      const active = btn.dataset.tab === tabKey;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    tabPanels.forEach((panel) => {
      panel.hidden = panel.id !== 'panel-' + tabKey;
    });

    entryChips.forEach((chip) => {
      chip.classList.toggle('is-active', chip.dataset.jumpTab === tabKey);
    });
  }

  function populateServices(direction, selectedName) {
    const items = SERVICE_CATALOG[direction] || SERVICE_CATALOG.cleaning;
    serviceSelect.textContent = '';

    items.forEach((item) => {
      const opt = document.createElement('option');
      opt.value = item.name;
      opt.textContent = item.name;
      if (selectedName && item.name === selectedName) {
        opt.selected = true;
      }
      serviceSelect.appendChild(opt);
    });

    updateEstimate();
  }

  function updateEstimate() {
    const direction = directionSelect.value;
    const items = SERVICE_CATALOG[direction] || [];
    const current = items.find((i) => i.name === serviceSelect.value) || items[0];

    const showArea = current && current.mode === 'area';
    areaInput.closest('.form-group').hidden = !showArea;
    areaInput.required = showArea;

    if (!current) return;

    if (current.mode === 'area') {
      const rawArea = Number.parseInt(areaInput.value, 10);
      const safeArea = Number.isFinite(rawArea) ? Math.min(Math.max(rawArea, 15), 2000) : 45;
      const calc = Math.max(current.minPrice, safeArea * current.rate);
      estimateValue.textContent = 'от ' + formatRub(calc);
      estimateHint.textContent = 'Расчёт для ' + safeArea + ' м². Точную цену подтвердит менеджер.';
    } else if (current.mode === 'fixed') {
      estimateValue.textContent = direction === 'equipment' ? formatRub(current.price) : 'от ' + formatRub(current.price);
      estimateHint.textContent = direction === 'equipment'
        ? 'Актуальная стоимость из прайса компании «Клевер».'
        : 'Базовая стоимость выезда. Уточним детали по телефону.';
    } else {
      estimateValue.textContent = current.text;
      estimateHint.textContent = 'Подготовим персональное предложение или программу обучения.';
    }
  }

  function formatPhoneDigits(raw) {
    let digits = raw.replace(/\D/g, '');
    if (digits.startsWith('8')) digits = '7' + digits.slice(1);
    if (digits.length > 0 && !digits.startsWith('7')) digits = '7' + digits;
    digits = digits.slice(0, 11);

    if (digits.length === 0) return '';
    let formatted = '+7';
    if (digits.length > 1) formatted += ' (' + digits.slice(1, 4);
    if (digits.length >= 4) formatted += ')';
    if (digits.length > 4) formatted += ' ' + digits.slice(4, 7);
    if (digits.length > 7) formatted += '-' + digits.slice(7, 9);
    if (digits.length > 9) formatted += '-' + digits.slice(9, 11);
    return formatted;
  }

  function clearErrors() {
    nameError.textContent = '';
    phoneError.textContent = '';
    consentError.textContent = '';
  }

  function validateForm() {
    clearErrors();
    let valid = true;

    const cleanName = nameInput.value.trim();
    if (cleanName.length < 2) {
      nameError.textContent = 'Введите имя (минимум 2 символа)';
      valid = false;
    }

    const phoneDigits = phoneInput.value.replace(/\D/g, '');
    if (phoneDigits.length !== 11) {
      phoneError.textContent = 'Введите корректный 11-значный номер';
      valid = false;
    }

    if (!consentCheckbox.checked) {
      consentError.textContent = 'Необходимо согласие на обработку данных';
      valid = false;
    }

    return valid;
  }

  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  entryChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const targetTab = chip.dataset.jumpTab;
      switchTab(targetTab);
      directionSelect.value = targetTab;
      populateServices(targetTab);
      document.getElementById('catalog').scrollIntoView({ behavior: 'smooth' });
    });
  });

  prefillButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const parts = (btn.dataset.prefill || '').split('|');
      const dir = parts[0];
      const srv = parts[1];
      if (SERVICE_CATALOG[dir]) {
        directionSelect.value = dir;
        populateServices(dir, srv);
      }
      document.getElementById('booking').scrollIntoView({ behavior: 'smooth' });
    });
  });

  directionSelect.addEventListener('change', () => {
    populateServices(directionSelect.value);
  });

  serviceSelect.addEventListener('change', updateEstimate);
  areaInput.addEventListener('input', updateEstimate);

  phoneInput.addEventListener('input', () => {
    phoneInput.value = formatPhoneDigits(phoneInput.value);
  });

  bookingForm.addEventListener('submit', (event) => {
    event.preventDefault();

    // Anti-bot honeypot & rate-limit cooldown
    if (honeypotInput.value.trim() !== '') return;
    const now = Date.now();
    if (now - lastSubmitTs < 3000) return;

    if (!validateForm()) return;
    lastSubmitTs = now;

    const cleanName = nameInput.value.trim().slice(0, 60);
    const cleanPhone = phoneInput.value.trim().slice(0, 18);
    const selectedService = serviceSelect.value;
    const callbackTime = timeSelect.value;
    const cleanComment = commentInput.value.trim().slice(0, 200);
    const estimateText = estimateValue.textContent;

    const areaPart = areaInput.closest('.form-group').hidden
      ? ''
      : '\nПлощадь: ' + areaInput.value + ' м²';
    const commentPart = cleanComment ? '\nКомментарий: ' + cleanComment : '';

    const message =
      'Здравствуйте! Заявка с сайта «Клевер»:\n' +
      'Услуга: ' + selectedService + '\n' +
      'Ориентир: ' + estimateText +
      areaPart +
      '\nИмя: ' + cleanName +
      '\nТелефон: ' + cleanPhone +
      '\nУдобное время: ' + callbackTime +
      commentPart;

    whatsappSendLink.href = 'https://wa.me/' + WHATSAPP_PHONE + '?text=' + encodeURIComponent(message);
    successSummary.textContent = cleanName + ', ваша заявка на «' + selectedService + '» (' + estimateText + ') готова к отправке.';

    bookingForm.hidden = true;
    bookingSuccess.hidden = false;
  });

  resetBookingBtn.addEventListener('click', () => {
    bookingForm.reset();
    populateServices(directionSelect.value);
    clearErrors();
    bookingSuccess.hidden = true;
    bookingForm.hidden = false;
  });

  // Init
  populateServices('cleaning');
})();
