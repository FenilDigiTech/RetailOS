/* RetailOS — multi-role retail management demo (vanilla JS, LocalStorage) */
(() => {
  'use strict';
  const KEY = 'retailos.v1';
  const $ = (s, el = document) => el.querySelector(s);
  const inr = n => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  const uid = p => p + Math.random().toString(36).slice(2, 8);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- plans & permissions ---------- */
  const PLANS = {
    starter: { name: 'Starter', price: 499, branches: 1, workers: 3, perks: ['1 branch', '3 staff accounts', 'POS billing', 'Basic reports'] },
    growth: { name: 'Growth', price: 1499, branches: 5, workers: 25, perks: ['5 branches', '25 staff accounts', 'Inventory alerts', 'Role permissions', 'Branch reports'] },
    enterprise: { name: 'Enterprise', price: 3999, branches: 999, workers: 999, perks: ['Unlimited branches', 'Unlimited staff', 'Priority support', 'Custom roles', 'API access'] },
  };
  const PERMS = {
    owner: ['dashboard', 'pos', 'inventory', 'invoices', 'branches', 'workers', 'plan', 'settings'],
    manager: ['dashboard', 'pos', 'inventory', 'invoices', 'settings'],
    cashier: ['dashboard', 'pos', 'settings'],
  };
  const PAGES = {
    dashboard: ['📊', 'Dashboard'], pos: ['🧾', 'Billing (POS)'], inventory: ['📦', 'Inventory'], invoices: ['📑', 'Invoices'],
    branches: ['🏬', 'Branches'], workers: ['👥', 'Workers'], plan: ['💎', 'Subscription'], settings: ['⚙️', 'Settings'],
  };

  /* ---------- seed data ---------- */
  function seed() {
    const b1 = 'b_main', b2 = 'b_vesu';
    const products = [
      ['🍚', 'Basmati Rice 5kg', 649, 5], ['🛢️', 'Sunflower Oil 1L', 165, 5], ['🧂', 'Tata Salt 1kg', 28, 5], ['🍫', 'Dairy Milk', 45, 18],
      ['🥛', 'Amul Milk 1L', 68, 5], ['🧴', 'Shampoo 340ml', 289, 18], ['🧼', 'Soap (4 pack)', 160, 18], ['🍪', 'Parle-G 800g', 90, 5],
      ['☕', 'Coffee 200g', 420, 18], ['🍵', 'Tea 500g', 275, 5], ['🥤', 'Cold Drink 2L', 99, 28], ['🍝', 'Pasta 500g', 110, 12],
    ].map(([emoji, name, price, gst], i) => ({ id: 'p' + i, emoji, name, price, gst, stock: { [b1]: 20 + (i * 7) % 30, [b2]: 4 + (i * 5) % 18 } }));
    const invoices = [];
    const now = Date.now();
    for (let d = 6; d >= 0; d--) {
      for (let k = 0; k < 2 + ((d * 3) % 4); k++) {
        const p = products[(d * 5 + k * 3) % products.length], q = 1 + ((d + k) % 3);
        const sub = p.price * q, tax = sub * p.gst / 100;
        invoices.push({ id: 'INV-' + (1000 + invoices.length), at: now - d * 864e5 - k * 36e5, branch: k % 2 ? b2 : b1, by: 'cashier@retailos.demo',
          customer: ['Walk-in', 'Riya Shah', 'Amit Patel', 'Walk-in'][k % 4], lines: [{ id: p.id, name: p.name, price: p.price, gst: p.gst, qty: q }],
          sub, tax, disc: 0, total: Math.round(sub + tax) });
      }
    }
    return {
      plan: 'growth',
      branches: [{ id: b1, name: 'Main Branch — Adajan', city: 'Surat' }, { id: b2, name: 'Vesu Branch', city: 'Surat' }],
      users: [
        { id: 'u1', name: 'Fenil Patel', email: 'owner@retailos.demo', pass: 'owner123', role: 'owner', branch: b1, active: true },
        { id: 'u2', name: 'Kunal Mehta', email: 'manager@retailos.demo', pass: 'manager123', role: 'manager', branch: b1, active: true },
        { id: 'u3', name: 'Pooja Desai', email: 'cashier@retailos.demo', pass: 'cashier123', role: 'cashier', branch: b2, active: true },
      ],
      products, invoices,
    };
  }

  let db;
  try { db = JSON.parse(localStorage.getItem(KEY)) || seed(); } catch { db = seed(); }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* storage unavailable */ } };
  let session = null; try { session = JSON.parse(sessionStorage.getItem(KEY + '.s')); } catch { }
  let page = 'dashboard', branch = null, cart = [];

  const me = () => db.users.find(u => u.id === session?.uid);
  const can = p => PERMS[me()?.role]?.includes(p);
  const branchName = id => db.branches.find(b => b.id === id)?.name || '—';

  /* ---------- ui helpers ---------- */
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2200); }
  function modal(html, onMount) { $('#modalBox').innerHTML = html; $('#modal').classList.remove('hidden'); onMount && onMount($('#modalBox')); }
  function closeModal() { $('#modal').classList.add('hidden'); }
  $('#modal').addEventListener('click', e => { if (e.target.id === 'modal' || e.target.dataset.close !== undefined) closeModal(); });

  /* ---------- auth ---------- */
  function login(email, pass) {
    const u = db.users.find(x => x.email.toLowerCase() === email.toLowerCase() && x.pass === pass);
    if (!u) return 'Wrong email or password.';
    if (!u.active) return 'This account is disabled by the owner.';
    session = { uid: u.id }; try { sessionStorage.setItem(KEY + '.s', JSON.stringify(session)); } catch { }
    branch = u.role === 'owner' ? db.branches[0].id : u.branch; page = 'dashboard'; cart = [];
    boot(); return null;
  }
  $('#loginForm').addEventListener('submit', e => { e.preventDefault(); $('#loginErr').textContent = login($('#email').value.trim(), $('#password').value) || ''; });
  document.querySelectorAll('[data-demo]').forEach(b => b.addEventListener('click', () => {
    const r = b.dataset.demo; $('#email').value = r + '@retailos.demo'; $('#password').value = r + '123'; $('#loginForm').requestSubmit();
  }));
  $('#logout').addEventListener('click', () => { session = null; try { sessionStorage.removeItem(KEY + '.s'); } catch { } boot(); });
  $('#menuBtn').addEventListener('click', () => $('.side').classList.toggle('open'));

  /* ---------- shell ---------- */
  function boot() {
    const u = me();
    $('#login').classList.toggle('hidden', !!u); $('#app').classList.toggle('hidden', !u);
    if (!u) return;
    if (!branch) branch = u.role === 'owner' ? db.branches[0].id : u.branch;
    $('#nav').innerHTML = PERMS[u.role].map(p => `<a data-p="${p}" class="${p === page ? 'active' : ''}">${PAGES[p][0]} ${PAGES[p][1]}</a>`).join('');
    $('#nav').querySelectorAll('a').forEach(a => a.onclick = () => { page = a.dataset.p; $('.side').classList.remove('open'); boot(); });
    $('#who').innerHTML = `<b>${esc(u.name)}</b>${{ owner: '👑 Owner', manager: '🧑‍💼 Manager', cashier: '🧾 Cashier' }[u.role]} · ${esc(branchName(u.branch))}`;
    const sel = $('#branchSel');
    const allowed = u.role === 'owner' ? db.branches : db.branches.filter(b => b.id === u.branch);
    sel.innerHTML = allowed.map(b => `<option value="${b.id}" ${b.id === branch ? 'selected' : ''}>${esc(b.name)}</option>`).join('');
    sel.disabled = u.role !== 'owner'; sel.onchange = () => { branch = sel.value; cart = []; render(); };
    $('#planBadge').textContent = '💎 ' + PLANS[db.plan].name;
    render();
  }
  function render() {
    if (!can(page)) page = 'dashboard';
    $('#pageTitle').textContent = PAGES[page][1];
    ({ dashboard, pos, inventory, invoices, branches, workers, plan, settings })[page]($('#view'));
  }

  /* ---------- pages ---------- */
  function dashboard(v) {
    const inv = db.invoices.filter(i => i.branch === branch);
    const today = new Date().toDateString();
    const todays = inv.filter(i => new Date(i.at).toDateString() === today);
    const sum = a => a.reduce((s, i) => s + i.total, 0);
    const low = db.products.filter(p => (p.stock[branch] || 0) < 8);
    const days = [...Array(7)].map((_, k) => { const d = new Date(Date.now() - (6 - k) * 864e5); return { l: d.toLocaleDateString('en-IN', { weekday: 'short' }), t: sum(inv.filter(i => new Date(i.at).toDateString() === d.toDateString())) }; });
    const max = Math.max(1, ...days.map(d => d.t));
    const top = {}; inv.forEach(i => i.lines.forEach(l => top[l.name] = (top[l.name] || 0) + l.qty));
    const topList = Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 5);
    v.innerHTML = `
      <div class="grid">
        <div class="card stat"><div class="k">Today's sales</div><div class="v">${inr(sum(todays))}</div></div>
        <div class="card stat"><div class="k">Bills today</div><div class="v">${todays.length}</div></div>
        <div class="card stat"><div class="k">7-day revenue</div><div class="v">${inr(sum(inv))}</div></div>
        <div class="card stat"><div class="k">Low-stock items</div><div class="v" style="color:${low.length ? 'var(--warn)' : 'var(--ok)'}">${low.length}</div></div>
      </div>
      <div class="grid" style="grid-template-columns:2fr 1fr">
        <div class="card"><h3>📈 Sales — last 7 days · ${esc(branchName(branch))}</h3>
          <div class="bars">${days.map(d => `<div class="bar"><span>${d.t ? inr(d.t).replace('₹', '') : ''}</span><i style="height:${(d.t / max) * 120}px"></i>${d.l}</div>`).join('')}</div></div>
        <div class="card"><h3>🔥 Top sellers</h3>${topList.length ? '<table>' + topList.map(([n, q]) => `<tr><td>${esc(n)}</td><td class="right">${q}</td></tr>`).join('') + '</table>' : '<p class="muted">No sales yet.</p>'}</div>
      </div>
      ${low.length ? `<div class="card"><h3>⚠️ Low stock</h3><div class="row">${low.map(p => `<span class="badge warn">${p.emoji} ${esc(p.name)} · ${p.stock[branch] || 0}</span>`).join('')}</div></div>` : ''}`;
  }

  function pos(v) {
    const totals = () => {
      const sub = cart.reduce((s, l) => s + l.price * l.qty, 0), tax = cart.reduce((s, l) => s + l.price * l.qty * l.gst / 100, 0);
      const disc = Math.min(Number($('#disc')?.value || 0), sub + tax); return { sub, tax, disc, total: Math.round(sub + tax - disc) };
    };
    v.innerHTML = `
      <div class="pos">
        <div class="card"><div class="row"><h3 style="margin:0">Products</h3><span class="spacer"></span><input id="q" placeholder="🔍 Search products…" style="max-width:240px"></div>
          <div class="products" id="plist" style="margin-top:14px"></div></div>
        <div class="card"><h3>🧾 Current bill</h3>
          <input id="cust" placeholder="Customer name (optional)" class="w100">
          <div id="cartBox" style="margin:10px 0"></div>
          <label>Discount (₹)<input id="disc" type="number" min="0" value="0"></label>
          <div class="totals" id="tot"></div>
          <div class="row" style="margin-top:12px"><button class="btn ghost" id="clr">Clear</button><span class="spacer"></span><button class="btn primary" id="pay">Charge &amp; print</button></div>
        </div>
      </div>`;
    const drawProducts = () => {
      const q = $('#q').value.toLowerCase();
      $('#plist').innerHTML = db.products.filter(p => p.name.toLowerCase().includes(q)).map(p => {
        const st = p.stock[branch] || 0;
        return `<div class="prod ${st ? '' : 'out'}" data-id="${p.id}"><div class="e">${p.emoji}</div><div class="n">${esc(p.name)}</div><div class="p">${inr(p.price)}</div><div class="muted small">Stock ${st} · GST ${p.gst}%</div></div>`;
      }).join('');
      $('#plist').querySelectorAll('.prod').forEach(el => el.onclick = () => add(el.dataset.id));
    };
    const drawCart = () => {
      $('#cartBox').innerHTML = cart.length ? cart.map(l => `<div class="cart-line"><span class="n">${esc(l.name)}<br><span class="muted small">${inr(l.price)} · GST ${l.gst}%</span></span>
        <div class="qty"><button data-d="-1" data-id="${l.id}">−</button><b>${l.qty}</b><button data-d="1" data-id="${l.id}">+</button></div><b style="width:80px;text-align:right">${inr(l.price * l.qty)}</b></div>`).join('')
        : '<p class="muted small">Tap a product to add it.</p>';
      $('#cartBox').querySelectorAll('button').forEach(b => b.onclick = () => add(b.dataset.id, +b.dataset.d));
      const t = totals();
      $('#tot').innerHTML = `<div><span>Subtotal</span><span>${inr(t.sub)}</span></div><div><span>GST</span><span>${inr(t.tax)}</span></div><div><span>Discount</span><span>− ${inr(t.disc)}</span></div><div class="grand"><span>Total</span><span>${inr(t.total)}</span></div>`;
    };
    const add = (id, d = 1) => {
      const p = db.products.find(x => x.id === id); const st = p.stock[branch] || 0;
      let l = cart.find(x => x.id === id);
      if (!l && d > 0) { l = { id, name: p.name, price: p.price, gst: p.gst, qty: 0 }; cart.push(l); }
      if (!l) return;
      if (d > 0 && l.qty + 1 > st) return toast('Not enough stock in this branch');
      l.qty += d; cart = cart.filter(x => x.qty > 0); drawCart();
    };
    $('#q').oninput = drawProducts; $('#disc').oninput = drawCart;
    $('#clr').onclick = () => { cart = []; drawCart(); };
    $('#pay').onclick = () => {
      if (!cart.length) return toast('Bill is empty');
      const t = totals();
      const inv = { id: 'INV-' + (1000 + db.invoices.length), at: Date.now(), branch, by: me().email, customer: $('#cust').value.trim() || 'Walk-in', lines: cart.map(l => ({ ...l })), ...t };
      cart.forEach(l => { const p = db.products.find(x => x.id === l.id); p.stock[branch] = (p.stock[branch] || 0) - l.qty; });
      db.invoices.push(inv); save(); cart = [];
      showInvoice(inv); pos(v);
    };
    drawProducts(); drawCart();
  }

  function showInvoice(i) {
    modal(`<div class="invoice"><div style="display:flex;justify-content:space-between"><b style="font-size:18px">🛒 RetailOS</b><b>${i.id}</b></div>
      <div>${esc(branchName(i.branch))}<br>${new Date(i.at).toLocaleString('en-IN')}<br>Customer: ${esc(i.customer)}</div>
      <table style="margin-top:10px"><tr><th>Item</th><th>Qty</th><th class="right">Amount</th></tr>
      ${i.lines.map(l => `<tr><td>${esc(l.name)}</td><td>${l.qty}</td><td class="right">${inr(l.price * l.qty)}</td></tr>`).join('')}</table>
      <div style="text-align:right;margin-top:8px">Subtotal ${inr(i.sub)}<br>GST ${inr(i.tax)}<br>Discount − ${inr(i.disc)}<br><b style="font-size:18px">Total ${inr(i.total)}</b></div>
      <p style="text-align:center;margin:12px 0 0">Thank you for shopping! 🙏</p></div>
      <div class="row"><button class="btn ghost" data-close>Close</button><span class="spacer"></span><button class="btn primary" onclick="window.print()">🖨️ Print</button></div>`);
  }

  function inventory(v) {
    v.innerHTML = `<div class="card"><div class="row"><h3 style="margin:0">📦 Stock · ${esc(branchName(branch))}</h3><span class="spacer"></span><button class="btn primary sm" id="addP">+ Product</button></div>
      <div class="tbl-wrap"><table style="margin-top:10px"><tr><th>Product</th><th>Price</th><th>GST</th><th>Stock</th><th></th></tr>
      ${db.products.map(p => { const s = p.stock[branch] || 0; return `<tr><td>${p.emoji} ${esc(p.name)}</td><td>${inr(p.price)}</td><td>${p.gst}%</td>
        <td><span class="badge ${s === 0 ? 'bad' : s < 8 ? 'warn' : 'ok'}">${s}</span></td>
        <td class="right"><button class="btn sm" data-in="${p.id}">+ Stock</button> <button class="btn sm" data-ed="${p.id}">Edit</button></td></tr>`; }).join('')}
      </table></div></div>`;
    v.querySelectorAll('[data-in]').forEach(b => b.onclick = () => {
      const p = db.products.find(x => x.id === b.dataset.in);
      modal(`<h3>Add stock — ${esc(p.name)}</h3><label>Quantity<input id="mq" type="number" min="1" value="10"></label><div class="row"><button class="btn ghost" data-close>Cancel</button><span class="spacer"></span><button class="btn primary" id="ok">Add</button></div>`,
        m => $('#ok', m).onclick = () => { p.stock[branch] = (p.stock[branch] || 0) + Math.max(0, +$('#mq', m).value); save(); closeModal(); toast('Stock updated'); inventory(v); });
    });
    const form = p => modal(`<h3>${p ? 'Edit' : 'New'} product</h3>
      <label>Emoji<input id="me" value="${p ? p.emoji : '📦'}"></label><label>Name<input id="mn" value="${esc(p?.name || '')}"></label>
      <label>Price (₹)<input id="mp" type="number" value="${p?.price || ''}"></label><label>GST %<select id="mg">${[0, 5, 12, 18, 28].map(g => `<option ${p?.gst === g ? 'selected' : ''}>${g}</option>`).join('')}</select></label>
      <div class="row"><button class="btn ghost" data-close>Cancel</button><span class="spacer"></span><button class="btn primary" id="ok">Save</button></div>`,
      m => $('#ok', m).onclick = () => {
        const name = $('#mn', m).value.trim(), price = +$('#mp', m).value; if (!name || !price) return toast('Name and price required');
        if (p) Object.assign(p, { emoji: $('#me', m).value, name, price, gst: +$('#mg', m).value });
        else db.products.push({ id: uid('p'), emoji: $('#me', m).value, name, price, gst: +$('#mg', m).value, stock: {} });
        save(); closeModal(); toast('Product saved'); inventory(v);
      });
    $('#addP').onclick = () => form(null);
    v.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => form(db.products.find(x => x.id === b.dataset.ed)));
  }

  function invoices(v) {
    const list = db.invoices.filter(i => i.branch === branch).sort((a, b) => b.at - a.at);
    v.innerHTML = `<div class="card"><h3>📑 Invoices · ${esc(branchName(branch))} <span class="muted small">(${list.length})</span></h3><div class="tbl-wrap"><table>
      <tr><th>No.</th><th>Date</th><th>Customer</th><th>Items</th><th class="right">Total</th><th></th></tr>
      ${list.map(i => `<tr><td>${i.id}</td><td>${new Date(i.at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</td><td>${esc(i.customer)}</td><td>${i.lines.reduce((s, l) => s + l.qty, 0)}</td><td class="right"><b>${inr(i.total)}</b></td><td class="right"><button class="btn sm" data-v="${i.id}">View</button></td></tr>`).join('')}
      </table></div></div>`;
    v.querySelectorAll('[data-v]').forEach(b => b.onclick = () => showInvoice(db.invoices.find(i => i.id === b.dataset.v)));
  }

  function branches(v) {
    const lim = PLANS[db.plan].branches;
    v.innerHTML = `<div class="card"><div class="row"><h3 style="margin:0">🏬 Branches <span class="muted small">${db.branches.length} / ${lim > 900 ? '∞' : lim}</span></h3><span class="spacer"></span><button class="btn primary sm" id="addB">+ Branch</button></div>
      <div class="grid" style="margin-top:14px">${db.branches.map(b => {
        const sales = db.invoices.filter(i => i.branch === b.id).reduce((s, i) => s + i.total, 0), staff = db.users.filter(u => u.branch === b.id).length;
        return `<div class="card" style="background:var(--panel2)"><b>${esc(b.name)}</b><p class="muted small">📍 ${esc(b.city)}</p><div class="row"><span class="badge">👥 ${staff} staff</span><span class="badge ok">${inr(sales)}</span></div></div>`;
      }).join('')}</div></div>`;
    $('#addB').onclick = () => {
      if (db.branches.length >= lim) return toast(`Your ${PLANS[db.plan].name} plan allows ${lim} branch(es). Upgrade in Subscription.`);
      modal(`<h3>New branch</h3><label>Name<input id="bn" placeholder="e.g. Varachha Branch"></label><label>City<input id="bc" value="Surat"></label>
        <div class="row"><button class="btn ghost" data-close>Cancel</button><span class="spacer"></span><button class="btn primary" id="ok">Create</button></div>`,
        m => $('#ok', m).onclick = () => { const n = $('#bn', m).value.trim(); if (!n) return; db.branches.push({ id: uid('b_'), name: n, city: $('#bc', m).value.trim() }); save(); closeModal(); toast('Branch created'); boot(); });
    };
  }

  function workers(v) {
    const lim = PLANS[db.plan].workers;
    v.innerHTML = `<div class="card"><div class="row"><h3 style="margin:0">👥 Workers <span class="muted small">${db.users.length} / ${lim > 900 ? '∞' : lim}</span></h3><span class="spacer"></span><button class="btn primary sm" id="addW">+ Worker</button></div>
      <div class="tbl-wrap"><table style="margin-top:10px"><tr><th>Name</th><th>Email</th><th>Role</th><th>Branch</th><th>Status</th><th></th></tr>
      ${db.users.map(u => `<tr><td>${esc(u.name)}</td><td class="muted">${esc(u.email)}</td><td>${u.role}</td><td>${esc(branchName(u.branch))}</td>
        <td><span class="badge ${u.active ? 'ok' : 'bad'}">${u.active ? 'Active' : 'Disabled'}</span></td>
        <td class="right">${u.role === 'owner' ? '' : `<button class="btn sm" data-t="${u.id}">${u.active ? 'Disable' : 'Enable'}</button> <button class="btn sm danger" data-x="${u.id}">Remove</button>`}</td></tr>`).join('')}
      </table></div></div>`;
    v.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { const u = db.users.find(x => x.id === b.dataset.t); u.active = !u.active; save(); workers(v); });
    v.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { db.users = db.users.filter(x => x.id !== b.dataset.x); save(); toast('Worker removed'); workers(v); });
    $('#addW').onclick = () => {
      if (db.users.length >= lim) return toast(`Your plan allows ${lim} staff accounts. Upgrade to add more.`);
      modal(`<h3>New worker</h3><label>Name<input id="wn"></label><label>Email<input id="we" type="email"></label><label>Password<input id="wp" value="pass123"></label>
        <label>Role<select id="wr"><option value="cashier">Cashier</option><option value="manager">Manager</option></select></label>
        <label>Branch<select id="wb">${db.branches.map(b => `<option value="${b.id}">${esc(b.name)}</option>`).join('')}</select></label>
        <div class="row"><button class="btn ghost" data-close>Cancel</button><span class="spacer"></span><button class="btn primary" id="ok">Add</button></div>`,
        m => $('#ok', m).onclick = () => {
          const name = $('#wn', m).value.trim(), email = $('#we', m).value.trim();
          if (!name || !email) return toast('Name and email required');
          if (db.users.some(u => u.email.toLowerCase() === email.toLowerCase())) return toast('Email already used');
          db.users.push({ id: uid('u'), name, email, pass: $('#wp', m).value, role: $('#wr', m).value, branch: $('#wb', m).value, active: true });
          save(); closeModal(); toast('Worker added'); workers(v);
        });
    };
  }

  function plan(v) {
    v.innerHTML = `<div class="plans">${Object.entries(PLANS).map(([k, p]) => `<div class="card plan ${k === db.plan ? 'cur' : ''}">
      <span class="badge ${k === db.plan ? 'ok' : ''}">${k === db.plan ? 'Current plan' : p.name}</span><h3 style="margin-top:12px">${p.name}</h3>
      <div class="price">${inr(p.price)}<span class="muted small"> / month</span></div><ul>${p.perks.map(x => `<li>${x}</li>`).join('')}</ul>
      ${k === db.plan ? '' : `<button class="btn primary w100" data-plan="${k}">Switch to ${p.name}</button>`}</div>`).join('')}</div>
      <p class="muted small">Demo only — no payment is taken. In production this connects to Razorpay subscriptions.</p>`;
    v.querySelectorAll('[data-plan]').forEach(b => b.onclick = () => {
      const p = PLANS[b.dataset.plan];
      if (db.branches.length > p.branches || db.users.length > p.workers) return toast(`Too many branches/staff for ${p.name}. Remove some first.`);
      db.plan = b.dataset.plan; save(); toast('Plan changed to ' + p.name); boot();
    });
  }

  function settings(v) {
    const u = me();
    v.innerHTML = `<div class="grid">
      <div class="card"><h3>🙍 My account</h3><p><b>${esc(u.name)}</b><br><span class="muted">${esc(u.email)}</span></p><p>Role: <span class="badge">${u.role}</span></p>
        <p class="muted small">Allowed modules: ${PERMS[u.role].map(p => PAGES[p][1]).join(', ')}</p></div>
      ${u.role === 'owner' ? `<div class="card"><h3>🧹 Demo data</h3><p class="muted small">Reset every branch, product, worker and invoice to the original demo.</p><button class="btn danger" id="reset">Reset demo</button></div>` : ''}
    </div>`;
    const r = $('#reset'); if (r) r.onclick = () => { db = seed(); save(); branch = null; toast('Demo data reset'); boot(); };
  }

  boot();
})();
