// web/public/common.js - Hàm dùng chung cho giao diện
// Người phụ trách: Nguyễn Thị Cẩm Tiên
window.App = (() => {
  const STATUS_XE = { SAN_SANG: "Sẵn sàng", DANG_THUE: "Đang thuê", DANG_BAO_TRI: "Đang bảo trì", NGUNG_HOAT_DONG: "Ngừng hoạt động" };
  const STATUS_BT = { CHO_BAO_TRI: "Chờ bảo trì", DANG_BAO_TRI: "Đang bảo trì", DA_HOAN_THANH: "Đã hoàn thành" };
  const tabs = {};

  async function api(method, url, body) {
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    let json = {};
    try { json = await res.json(); } catch { /* không có nội dung */ }
    if (!res.ok) throw new Error(json.error || `Lỗi ${res.status}`);
    return json.data;
  }

  let toastTimer;
  function toast(message, isError = false) {
    const box = document.getElementById("toast");
    box.textContent = message;
    box.className = isError ? "error" : "ok";
    box.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { box.hidden = true; }, 3500);
  }

  // Chạy một thao tác, báo lỗi bằng toast thay vì để lỗi treo
  async function run(fn, successMessage) {
    try {
      const result = await fn();
      if (successMessage) toast(successMessage);
      return result;
    } catch (err) {
      toast(err.message, true);
    }
  }

  const money = (n) => (n === null || n === undefined ? "" : `${Number(n).toLocaleString("vi-VN")} đ`);
  const text = (v) => (v === null || v === undefined ? "" : String(v));

  // Vẽ bảng bằng textContent (không chèn HTML từ dữ liệu)
  // columns: [{ label, get(row) }]  actions: (row) => [{ label, cls, onClick }]
  function renderTable(container, rows, columns, actions) {
    container.replaceChildren();
    if (!rows || rows.length === 0) {
      const p = document.createElement("p");
      p.className = "muted";
      p.textContent = "Không có dữ liệu.";
      container.append(p);
      return;
    }
    const table = document.createElement("table");
    const head = table.createTHead().insertRow();
    for (const c of columns) head.append(Object.assign(document.createElement("th"), { textContent: c.label }));
    if (actions) head.append(document.createElement("th"));
    const STATUS_BADGE = {
      "Sẵn sàng": "badge-ok",
      "Đã hoàn thành": "badge-ok",
      "Đang thuê": "badge-info",
      "Đang bảo trì": "badge-warn",
      "Chờ bảo trì": "badge-warn",
      "Ngừng hoạt động": "badge-muted",
    };
    const body = table.createTBody();
    for (const row of rows) {
      const tr = body.insertRow();
      for (const c of columns) {
        const td = tr.insertCell();
        const val = text(c.get(row));
        const badgeCls = STATUS_BADGE[val];
        if (badgeCls) {
          const span = document.createElement("span");
          span.className = `badge ${badgeCls}`;
          span.textContent = val;
          td.append(span);
        } else {
          td.textContent = val;
        }
      }
      if (actions) {
        const td = tr.insertCell();
        td.className = "row-actions";
        for (const a of actions(row)) {
          const b = document.createElement("button");
          b.type = "button";
          b.textContent = a.label;
          b.className = a.cls || "ghost";
          b.addEventListener("click", () => a.onClick(row));
          td.append(b);
        }
      }
    }
    const wrap = document.createElement("div");
    wrap.className = "table-wrap";
    wrap.append(table);
    container.append(wrap);
  }

  function fillSelect(select, items, valueOf, labelOf, emptyLabel) {
    select.replaceChildren();
    if (emptyLabel !== undefined) select.append(new Option(emptyLabel, ""));
    for (const it of items) select.append(new Option(labelOf(it), valueOf(it)));
  }

  function formData(form) {
    return Object.fromEntries(new FormData(form).entries());
  }

  function register(name, tab) { tabs[name] = tab; }

  function show(name) {
    for (const b of document.querySelectorAll("#tabs button")) b.classList.toggle("active", b.dataset.tab === name);
    for (const s of document.querySelectorAll("main > section")) s.hidden = s.id !== `tab-${name}`;
    if (tabs[name]?.load) run(tabs[name].load);
  }

  function start() {
    document.getElementById("tabs").addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-tab]");
      if (btn) show(btn.dataset.tab);
    });
    show("xe");
  }

  return { STATUS_XE, STATUS_BT, api, toast, run, money, text, renderTable, fillSelect, formData, register, start };
})();
