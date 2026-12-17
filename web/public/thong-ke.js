// web/public/thong-ke.js - Giao diện thống kê xe
// Người phụ trách: Phạm Thị Phương Linh
(() => {
  const root = document.getElementById("tab-thong-ke");
  root.innerHTML = `
    <h2>Thống kê</h2>
    <h3 style="margin-top:0">Số xe theo trạng thái</h3>
    <div id="tk-status" class="stats"></div>
    <h3>Chi phí bảo trì theo xe</h3>
    <div id="tk-cost-xe"></div>
    <h3>Chi phí bảo trì theo tháng</h3>
    <form id="tk-year-form" class="bar">
      <input id="tk-year" type="number" min="1900" max="9999" style="width:110px">
      <button>Xem</button>
    </form>
    <div id="tk-cost-month"></div>
    <h3>Xe được thuê nhiều nhất</h3>
    <form id="tk-top-form" class="bar">
      <label style="flex-direction:row;align-items:center;gap:8px">Số xe hiển thị <input id="tk-top" type="number" min="1" value="5" style="width:110px"></label>
      <button>Xem</button>
    </form>
    <div id="tk-top-table"></div>`;

  const yearInput = root.querySelector("#tk-year");
  yearInput.value = new Date().getFullYear();

  async function loadStatus() {
    const rows = await App.api("GET", "/api/thong-ke/trang-thai");
    const max = Math.max(1, ...rows.map((r) => r.soLuong));
    const box = root.querySelector("#tk-status");
    box.replaceChildren();
    for (const r of rows) {
      const d = document.createElement("div");
      d.className = "stat";
      const label = document.createElement("span");
      label.className = "muted";
      label.textContent = App.STATUS_XE[r.trangThai] || r.trangThai;
      const n = document.createElement("b");
      n.textContent = r.soLuong;
      const bar = document.createElement("div");
      bar.className = "bar-line";
      bar.style.width = `${(r.soLuong / max) * 100}%`;
      d.append(label, n, bar);
      box.append(d);
    }
  }

  async function loadCostByVehicle() {
    const rows = await App.api("GET", "/api/thong-ke/chi-phi-xe");
    App.renderTable(root.querySelector("#tk-cost-xe"), rows, [
      { label: "Mã xe", get: (r) => r.maXe },
      { label: "Số lần bảo trì", get: (r) => r.soLanBaoTri },
      { label: "Tổng chi phí", get: (r) => App.money(r.tongChiPhi) },
    ]);
  }

  async function loadCostByMonth() {
    const rows = await App.api("GET", `/api/thong-ke/chi-phi-thang?year=${encodeURIComponent(yearInput.value)}`);
    App.renderTable(root.querySelector("#tk-cost-month"), rows, [
      { label: "Tháng", get: (r) => r.thang },
      { label: "Số lần bảo trì", get: (r) => r.soLanBaoTri },
      { label: "Tổng chi phí", get: (r) => App.money(r.tongChiPhi) },
    ]);
  }

  async function loadTop() {
    const top = root.querySelector("#tk-top").value;
    const rows = await App.api("GET", `/api/thong-ke/xe-thue-nhieu?top=${encodeURIComponent(top)}`);
    App.renderTable(root.querySelector("#tk-top-table"), rows, [
      { label: "Mã xe", get: (r) => r.maXe },
      { label: "Số lần thuê", get: (r) => r.soLanThue },
    ]);
  }

  root.querySelector("#tk-year-form").addEventListener("submit", (e) => { e.preventDefault(); App.run(loadCostByMonth); });
  root.querySelector("#tk-top-form").addEventListener("submit", (e) => { e.preventDefault(); App.run(loadTop); });

  App.register("thong-ke", {
    load: async () => { await loadStatus(); await loadCostByVehicle(); await loadCostByMonth(); await loadTop(); },
  });
})();
