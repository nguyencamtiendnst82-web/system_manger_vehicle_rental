// web/public/bao-tri.js - Giao diện bảo trì xe
// Người phụ trách: Nguyễn Thị Cẩm Tiên
(() => {
  const root = document.getElementById("tab-bao-tri");
  root.innerHTML = `
    <div class="page-head">
      <h2>Bảo trì xe</h2>
      <div class="page-actions">
        <button type="button" id="bt-open-lich" class="ghost">+ Lập lịch bảo trì</button>
        <button type="button" id="bt-open-ngay">+ Bắt đầu bảo trì ngay</button>
      </div>
    </div>
    <form id="bt-lich" class="card grid" hidden>
      <label>Xe<select name="maXe" required></select></label>
      <label>Nội dung<input name="noiDung" required></label>
      <label>Ngày bắt đầu<input name="ngayBatDau" type="date" required></label>
      <label>Chi phí dự kiến (đ)<input name="chiPhi" type="number" min="0" value="0"></label>
      <div class="actions">
        <button>Lập lịch</button>
        <button type="button" id="bt-lich-cancel" class="ghost">Hủy</button>
      </div>
    </form>
    <form id="bt-ngay" class="card grid" hidden>
      <label>Xe<select name="maXe" required></select></label>
      <label>Nội dung<input name="noiDung" required></label>
      <label>Chi phí dự kiến (đ)<input name="chiPhi" type="number" min="0" value="0"></label>
      <div class="actions">
        <button>Bắt đầu</button>
        <button type="button" id="bt-ngay-cancel" class="ghost">Hủy</button>
      </div>
    </form>
    <h3>Danh sách phiếu bảo trì</h3>
    <div id="bt-table"></div>`;

  const lich = root.querySelector("#bt-lich");
  const ngay = root.querySelector("#bt-ngay");
  const openLichBtn = root.querySelector("#bt-open-lich");
  const openNgayBtn = root.querySelector("#bt-open-ngay");

  async function loadVehicles() {
    const xe = await App.api("GET", "/api/xe");
    for (const form of [lich, ngay]) {
      App.fillSelect(form.maXe, xe, (x) => x.maXe, (x) => `${x.bienSoXe} (${App.STATUS_XE[x.trangThai] || x.trangThai})`, "-- Chọn xe --");
    }
  }

  async function loadTable() {
    const rows = await App.api("GET", "/api/bao-tri");
    App.renderTable(root.querySelector("#bt-table"), rows, [
      { label: "Mã", get: (r) => r.maBT },
      { label: "Mã xe", get: (r) => r.maXe },
      { label: "Nội dung", get: (r) => r.noiDung },
      { label: "Bắt đầu", get: (r) => r.ngayBatDau },
      { label: "Kết thúc", get: (r) => r.ngayKetThuc },
      { label: "Chi phí", get: (r) => App.money(r.chiPhi) },
      { label: "Trạng thái", get: (r) => App.STATUS_BT[r.trangThai] || r.trangThai },
    ], (r) => {
      const list = [];
      if (r.trangThai === "CHO_BAO_TRI") {
        list.push({ label: "Bắt đầu", onClick: (row) => App.run(async () => {
          await App.api("POST", `/api/bao-tri/${row.maBT}/bat-dau`);
          await reloadAll();
        }, "Đã bắt đầu bảo trì") });
      }
      if (r.trangThai === "DANG_BAO_TRI") {
        list.push({ label: "Hoàn thành", onClick: (row) => App.run(async () => {
          const chiPhi = prompt("Chi phí thực tế (đ):", row.chiPhi ?? 0);
          if (chiPhi === null) return;
          await App.api("POST", `/api/bao-tri/${row.maBT}/hoan-thanh`, { chiPhi });
          await reloadAll();
          App.toast("Đã hoàn thành bảo trì");
        }) });
      }
      return list;
    });
  }

  async function reloadAll() {
    await loadVehicles();
    await loadTable();
  }

  function closeForms() {
    lich.reset();
    ngay.reset();
    lich.hidden = true;
    ngay.hidden = true;
  }

  openLichBtn.addEventListener("click", () => {
    const show = lich.hidden;
    closeForms();
    if (show) {
      lich.hidden = false;
      lich.maXe.focus();
    }
  });

  openNgayBtn.addEventListener("click", () => {
    const show = ngay.hidden;
    closeForms();
    if (show) {
      ngay.hidden = false;
      ngay.maXe.focus();
    }
  });

  root.querySelector("#bt-lich-cancel").addEventListener("click", closeForms);
  root.querySelector("#bt-ngay-cancel").addEventListener("click", closeForms);

  lich.addEventListener("submit", (e) => {
    e.preventDefault();
    App.run(async () => {
      await App.api("POST", "/api/bao-tri/lich", App.formData(lich));
      closeForms();
      await reloadAll();
    }, "Đã lập lịch bảo trì");
  });

  ngay.addEventListener("submit", (e) => {
    e.preventDefault();
    App.run(async () => {
      await App.api("POST", "/api/bao-tri/bat-dau", App.formData(ngay));
      closeForms();
      await reloadAll();
    }, "Đã bắt đầu bảo trì");
  });

  App.register("bao-tri", { load: reloadAll });
})();
