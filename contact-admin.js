// כפתור "כאן אפשר ליצור קשר עם מנהלת האתר" + תיבת הודעות למנהלת (נטענת דרך inject-download-png.js)
(() => {
  'use strict';
  if (window.__deletHakriaContactLoaded) return;
  window.__deletHakriaContactLoaded = true;

  const MAX_MESSAGE = 1000;
  let adminMessages = [];

  function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  const style = document.createElement('style');
  style.textContent = `
    .ca-bar{position:sticky;top:0;z-index:900;display:flex;align-items:center;justify-content:flex-start;gap:8px;flex-wrap:wrap;direction:rtl;background:#fbf7fb;color:#7a6474;padding:5px 12px;border-bottom:1px solid #f0e4ee}
    .ca-bar-text{font-size:16px;font-weight:600}
    .ca-main-btn{background:transparent;color:#8a6d85;border:1px solid #e3d3e0;border-radius:999px;padding:4px 12px;font:inherit;font-size:13.5px;font-weight:600;cursor:pointer}
    .ca-main-btn:hover{background:#f5edf4}
    .ca-inbox-btn{background:transparent;color:#8a6d85;border:1px solid #e3d3e0;border-radius:999px;padding:4px 12px;font:inherit;font-size:13.5px;font-weight:600;cursor:pointer}
    .ca-overlay{position:fixed;inset:0;z-index:2147483000;background:rgba(40,10,40,.55);display:flex;align-items:center;justify-content:center;padding:16px}
    .ca-overlay[hidden]{display:none!important}
    .ca-card{background:#fff;color:#222;width:min(560px,100%);max-height:90vh;overflow:auto;border-radius:18px;padding:20px;direction:rtl;text-align:right;box-shadow:0 12px 40px rgba(0,0,0,.35);box-sizing:border-box}
    .ca-card-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
    .ca-card h2{margin:0;font-size:24px;color:#7b1e63}
    .ca-close{background:none;border:0;font-size:28px;line-height:1;cursor:pointer;color:#555;padding:2px 6px}
    .ca-card label{display:block;font-weight:700;margin:14px 0 6px}
    .ca-card input[type=text],.ca-card textarea{width:100%;box-sizing:border-box;border:1.5px solid #d8b7d4;border-radius:10px;padding:10px 12px;font:inherit;font-size:16px;background:#fff;color:#222}
    .ca-card input[type=text]:focus,.ca-card textarea:focus{outline:3px solid rgba(194,24,122,.25);border-color:#c2187a}
    .ca-hint{color:#666;font-size:14px;margin:6px 0 0;line-height:1.5}
    .ca-counter{color:#888;font-size:13px;text-align:left;margin-top:4px}
    .ca-submit{width:100%;margin-top:16px;background:#c2187a;color:#fff;border:0;border-radius:12px;padding:13px;font:inherit;font-size:18px;font-weight:800;cursor:pointer}
    .ca-submit:disabled{opacity:.6;cursor:wait}
    .ca-status{margin-top:12px;font-weight:700;min-height:1.2em}
    .ca-error{color:#b00020}
    .ca-success{text-align:center;padding:26px 8px;font-size:20px;line-height:1.6}
    .ca-success .ca-big{font-size:46px;display:block;margin-bottom:8px}
    .ca-hp{position:absolute!important;left:-9999px!important;opacity:0!important;height:0!important;width:0!important}
    .ca-msg{border:1px solid #ecd7ea;border-radius:12px;padding:12px;margin:12px 0;background:#fffafd}
    .ca-msg-meta{color:#555;font-size:14px;line-height:1.7;word-break:break-word}
    .ca-msg-text{white-space:pre-wrap;word-break:break-word;margin:10px 0;font-size:16px;line-height:1.6}
    .ca-delete{background:#fff;border:1px solid #d33;color:#b00020;border-radius:8px;padding:6px 14px;font:inherit;font-weight:700;cursor:pointer}
    .ca-delete:disabled{opacity:.6;cursor:wait}
    @media (max-width:560px){.ca-bar{flex-wrap:wrap;gap:6px;padding:5px 8px}.ca-bar-text{display:none}.ca-main-btn{font-size:12.5px;padding:4px 8px;white-space:nowrap}.ca-inbox-btn{font-size:12.5px;padding:4px 8px;white-space:nowrap}.ca-card{padding:16px}}
  `;
  document.head.appendChild(style);

  function createModal(titleText) {
    const overlay = make('div', 'ca-overlay');
    overlay.hidden = true;
    const card = make('div', 'ca-card');
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');
    card.setAttribute('aria-label', titleText);
    const head = make('div', 'ca-card-head');
    head.appendChild(make('h2', '', titleText));
    const closeBtn = make('button', 'ca-close', '×');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'סגירה');
    head.appendChild(closeBtn);
    const body = make('div', 'ca-modal-body');
    card.appendChild(head);
    card.appendChild(body);
    overlay.appendChild(card);
    document.body.appendChild(overlay);
    const modal = {
      overlay,
      body,
      open() { overlay.hidden = false; },
      close() { overlay.hidden = true; },
      isOpen() { return !overlay.hidden; },
    };
    closeBtn.addEventListener('click', modal.close);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) modal.close(); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.isOpen()) modal.close();
    });
    return modal;
  }

  function formatDate(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleString('he-IL', { dateStyle: 'medium', timeStyle: 'short' });
  }

  function init() {
    if (!document.body) return;

    // ----- סרגל עליון עם הכפתור -----
    const bar = make('div', 'ca-bar');
    bar.setAttribute('dir', 'rtl');
    /* כפתור יצירת קשר קטן ושקט בראש האתר */
    const mainBtn = make('button', 'ca-main-btn', '✉️ כאן אפשר ליצור קשר עם מנהלת האתר');
    mainBtn.type = 'button';
    bar.appendChild(mainBtn);
    const inboxBtn = make('button', 'ca-inbox-btn', '📥 הודעות שהתקבלו');
    inboxBtn.type = 'button';
    if (!inboxBtn.hidden) inboxBtn.hidden = true;
    bar.appendChild(inboxBtn);
    document.body.insertBefore(bar, document.body.firstChild);

    // ----- טופס הודעה -----
    const contactModal = createModal('✉️ כאן אפשר ליצור קשר עם מנהלת האתר');
    const form = make('form');
    form.noValidate = true;

    form.appendChild(make('p', 'ca-hint', 'כאן אפשר ליצור קשר עם מנהלת האתר. אין חובה להשאיר שם או פרטי חזרה — רק אם תרצו שהמנהלת תחזור אליכן.'));

    const nameLabel = make('label', '', 'שם (לא חובה)');
    nameLabel.htmlFor = 'ca-name';
    form.appendChild(nameLabel);
    const nameInput = make('input');
    nameInput.type = 'text';
    nameInput.id = 'ca-name';
    nameInput.maxLength = 80;
    nameInput.autocomplete = 'name';
    form.appendChild(nameInput);

    const contactLabel = make('label', '', 'טלפון או מייל לחזרה (לא חובה)');
    contactLabel.htmlFor = 'ca-contact';
    form.appendChild(contactLabel);
    const contactInput = make('input');
    contactInput.type = 'text';
    contactInput.id = 'ca-contact';
    contactInput.maxLength = 120;
    contactInput.autocomplete = 'email';
    form.appendChild(contactInput);

    const msgLabel = make('label', '', 'ההודעה');
    msgLabel.htmlFor = 'ca-message';
    form.appendChild(msgLabel);
    const msgInput = make('textarea');
    msgInput.id = 'ca-message';
    msgInput.rows = 5;
    msgInput.maxLength = MAX_MESSAGE;
    msgInput.placeholder = 'כתבו כאן את ההודעה…';
    form.appendChild(msgInput);
    const counter = make('div', 'ca-counter', '0 / ' + MAX_MESSAGE);
    form.appendChild(counter);
    msgInput.addEventListener('input', () => {
      counter.textContent = msgInput.value.length + ' / ' + MAX_MESSAGE;
    });

    // שדה מוסתר נגד בוטים (לא נאסף על השולחת שום מידע נוסף)
    const honeypot = make('input', 'ca-hp');
    honeypot.type = 'text';
    honeypot.name = 'website';
    honeypot.tabIndex = -1;
    honeypot.autocomplete = 'off';
    honeypot.setAttribute('aria-hidden', 'true');
    form.appendChild(honeypot);

    const submitBtn = make('button', 'ca-submit', 'שליחת ההודעה');
    submitBtn.type = 'submit';
    form.appendChild(submitBtn);
    const status = make('div', 'ca-status');
    status.setAttribute('aria-live', 'polite');
    form.appendChild(status);
    contactModal.body.appendChild(form);

    const success = make('div', 'ca-success');
    success.hidden = true;
    success.appendChild(make('span', 'ca-big', '✅'));
    success.appendChild(make('div', '', 'תודה! ההודעה נשלחה למנהלת האתר.'));
    const successClose = make('button', 'ca-submit', 'סגירה');
    successClose.type = 'button';
    successClose.addEventListener('click', contactModal.close);
    success.appendChild(successClose);
    contactModal.body.appendChild(success);

    mainBtn.addEventListener('click', () => {
      form.hidden = false;
      success.hidden = true;
      status.textContent = '';
      status.className = 'ca-status';
      contactModal.open();
      setTimeout(() => msgInput.focus(), 50);
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const message = msgInput.value.trim();
      status.className = 'ca-status ca-error';
      if (!message) {
        status.textContent = 'יש לכתוב הודעה לפני השליחה.';
        msgInput.focus();
        return;
      }
      try {
        const last = Number(localStorage.getItem('ca-last-sent') || 0);
        if (Date.now() - last < 15000) {
          status.textContent = 'ההודעה הקודמת נשלחה ממש עכשיו. אפשר לשלוח שוב בעוד כמה שניות.';
          return;
        }
      } catch (_) { /* אחסון מקומי חסום — ממשיכים בלי הבדיקה */ }
      submitBtn.disabled = true;
      submitBtn.textContent = 'שולח…';
      status.textContent = '';
      try {
        const res = await fetch('/api/messages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          body: JSON.stringify({
            name: nameInput.value.trim(),
            contact: contactInput.value.trim(),
            message,
            website: honeypot.value,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'השליחה נכשלה. נסו שוב.');
        try { localStorage.setItem('ca-last-sent', String(Date.now())); } catch (_) {}
        form.reset();
        counter.textContent = '0 / ' + MAX_MESSAGE;
        form.hidden = true;
        success.hidden = false;
      } catch (err) {
        status.className = 'ca-status ca-error';
        status.textContent = err && err.message ? err.message : 'השליחה נכשלה. נסו שוב.';
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'שליחת ההודעה';
      }
    });

    // ----- תיבת הודעות למנהלת בלבד -----
    const inboxModal = createModal('📥 הודעות שהתקבלו');

    function updateInboxButton() {
      const inboxLabel = '📥 הודעות שהתקבלו' + (adminMessages.length ? ' (' + adminMessages.length + ')' : ''); if (inboxBtn.textContent !== inboxLabel) inboxBtn.textContent = inboxLabel;
    }

    function renderInbox() {
      inboxModal.body.innerHTML = '';
      if (!adminMessages.length) {
        inboxModal.body.appendChild(make('p', 'ca-hint', 'אין הודעות חדשות.'));
        return;
      }
      adminMessages.forEach((m) => {
        const card = make('div', 'ca-msg');
        const meta = make('div', 'ca-msg-meta');
        meta.appendChild(make('div', '', '📅 ' + formatDate(m.createdAt)));
        meta.appendChild(make('div', '', '👤 ' + (m.name || 'ללא שם')));
        meta.appendChild(make('div', '', '↩️ ' + (m.contact || 'לא הושארו פרטי חזרה')));
        card.appendChild(meta);
        card.appendChild(make('p', 'ca-msg-text', m.message || ''));
        const delBtn = make('button', 'ca-delete', '🗑️ מחיקה (טופל)');
        delBtn.type = 'button';
        delBtn.addEventListener('click', async () => {
          if (!delBtn.dataset.confirm) { delBtn.dataset.confirm = '1'; delBtn.textContent = 'בטוחה? לחצי שוב למחיקה'; setTimeout(() => { delete delBtn.dataset.confirm; delBtn.textContent = '🗑️ מחיקה (טופל)'; }, 10000); return; }
          delBtn.disabled = true;
          try {
            const res = await fetch('/api/messages/delete', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              credentials: 'same-origin',
              body: JSON.stringify({ id: m.id }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error || 'המחיקה נכשלה.');
            adminMessages = Array.isArray(data.messages) ? data.messages : [];
            updateInboxButton();
            renderInbox();
          } catch (err) {
            window.alert(err && err.message ? err.message : 'המחיקה נכשלה.');
            delBtn.disabled = false;
          }
        });
        card.appendChild(delBtn);
        inboxModal.body.appendChild(card);
      });
    }

    async function checkAdmin(openAfter) {
      try {
        const res = await fetch('/api/messages', { credentials: 'same-origin', cache: 'no-store' });
        if (!res.ok) {
          if (!inboxBtn.hidden) inboxBtn.hidden = true;
          if (inboxModal.isOpen()) inboxModal.close();
          return false;
        }
        const data = await res.json().catch(() => ({}));
        adminMessages = Array.isArray(data.messages) ? data.messages : [];
        if(inboxBtn.hidden)inboxBtn.hidden=false;
        updateInboxButton();
        if (openAfter) {
          renderInbox();
          inboxModal.open();
        }
        return true;
      } catch (_) {
        if (!inboxBtn.hidden) inboxBtn.hidden = true;
        return false;
      }
    }

    inboxBtn.addEventListener('click', () => { checkAdmin(true); });
    checkAdmin(false);
    setInterval(() => checkAdmin(false), 5000);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) checkAdmin(false);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
