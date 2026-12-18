// web/public/xe.js - Giao diện quản lý xe
// Người phụ trách: Siu Yang Ly
(() => {
  const root = document.getElementById("tab-xe");
  root.innerHTML = `
    <div class="page-head">
      <h2>Quản lý xe</h2>
      <div class="page-actions">
        <button type="button" id="xe-toggle">+ Thêm xe</button>
      </div>
    </div>
    <form id="xe-form" class="card grid" hidden>
      <input type="hidden" name="maXe">
      <label>Loại xe<select name="maLoaiXe" required></select></label>
      <label>Biển số<input name="bienSoXe" required></label>
      <label>Màu xe<input name="mauXe"></label>
      <label>Số km đã chạy<input name="soKmDaChay" type="number" min="0" value="0"></label>
      <label>Số chỗ<input name="soCho" type="number" min="1" required></label>
      <div class="actions">
        <button id="xe-save">Thêm xe</button>
        <button type="button" id="xe-cancel" class="ghost">Hủy</button>
      </div>
    </form>
    <form id="xe-filter" class="bar">
      <input name="keyword" placeholder="Tìm biển số hoặc màu xe">
      <select name="maLoaiXe"></select>
      <select name="trangThai"></select>
      <button>Tìm</button>
      <button type="button" id="xe-reset" class="ghost">Xóa lọc</button>
    </form>
    <div id="xe-table"></div>`;

  const form = root.querySelector("#xe-form");
  const filter = root.querySelector("#xe-filter");
  const toggleBtn = root.querySelector("#xe-toggle");
  const saveBtn = root.querySelector("#xe-save");
  const cancelBtn = root.querySelector("#xe-cancel");

  function resetForm() {
    form.reset();
    form.maXe.value = "";
    saveBtn.textContent = "Thêm xe";
    form.hidden = true;
  }

  function openAdd() {
    form.reset();
    form.maXe.value = "";
    saveBtn.textContent = "Thêm xe";
    form.hidden = false;
    form.maLoaiXe.focus();
  }

  function startEdit(x) {
    form.maXe.value = x.maXe;
    form.maLoaiXe.value = x.maLoaiXe;
    form.bienSoXe.value = x.bienSoXe;
    form.mauXe.value = x.mauXe ?? "";
    form.soKmDaChay.value = x.soKmDaChay ?? 0;
    form.soCho.value = x.soCho;
    saveBtn.textContent = "Lưu thay đổi";
    form.hidden = false;
    form.scrollIntoView({ behavior: "smooth" });
  }

  async function loadTypes() {
    const types = await App.api("GET", "/api/loai-xe");
    const label = (t) => `${t.tenLoaiXe} - ${t.hangXe}`;
    const keep = form.maLoaiXe.value;
    App.fillSelect(form.maLoaiXe, types, (t) => t.maLoaiXe, label, "-- Chọn loại xe --");
    form.maLoaiXe.value = keep;
    App.fillSelect(filter.maLoaiXe, types, (t) => t.maLoaiXe, label, "Tất cả loại xe");
    App.fillSelect(filter.trangThai, Object.entries(App.STATUS_XE), (e) => e[0], (e) => e[1], "Tất cả trạng thái");
  }

  async function loadList() {
    const q = new URLSearchParams(App.formData(filter));
    const rows = await App.api("GET", `/api/xe?${q}`);
    App.renderTable(root.querySelector("#xe-table"), rows, [
      { label: "Mã", get: (r) => r.maXe },
      { label: "Loại xe", get: (r) => `${r.tenLoaiXe} - ${r.hangXe}` },
      { label: "Biển số", get: (r) => r.bienSoXe },
      { label: "Màu", get: (r) => r.mauXe },
      { label: "Số km", get: (r) => r.soKmDaChay },
      { label: "Số chỗ", get: (r) => r.soCho },
      { label: "Trạng thái", get: (r) => App.STATUS_XE[r.trangThai] || r.trangThai },
    ], (r) => {
      const list = [{ label: "Sửa", onClick: startEdit }];
      if (r.trangThai === "SAN_SANG" || r.trangThai === "NGUNG_HOAT_DONG") {
        const next = r.trangThai === "SAN_SANG" ? "NGUNG_HOAT_DONG" : "SAN_SANG";
        list.push({
          label: next === "SAN_SANG" ? "Cho hoạt động lại" : "Ngừng hoạt động",
          onClick: (row) => App.run(async () => {
            await App.api("PUT", `/api/xe/${row.maXe}/trang-thai`, { trangThai: next });
            await loadList();
          }, "Đã đổi trạng thái xe"),
        });
      }
      list.push({
        label: "Xóa", cls: "danger",
        onClick: (row) => {
          if (!confirm(`Xóa xe ${row.bienSoXe}?`)) return;
          App.run(async () => {
            await App.api("DELETE", `/api/xe/${row.maXe}`);
            if (form.maXe.value == row.maXe) resetForm();
            await loadList();
          }, "Đã xóa xe");
        },
      });
      return list;
    });
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = App.formData(form);
    const id = data.maXe;
    delete data.maXe;
    App.run(async () => {
      if (id) await App.api("PUT", `/api/xe/${id}`, data);
      else await App.api("POST", "/api/xe", data);
      resetForm();
      await loadList();
    }, id ? "Đã lưu thay đổi" : "Đã thêm xe");
  });
  toggleBtn.addEventListener("click", () => {
    if (form.hidden) openAdd();
    else resetForm();
  });
  cancelBtn.addEventListener("click", resetForm);
  filter.addEventListener("submit", (e) => { e.preventDefault(); App.run(loadList); });
  root.querySelector("#xe-reset").addEventListener("click", () => { filter.reset(); App.run(loadList); });

  App.register("xe", { load: async () => { await loadTypes(); await loadList(); } });
})();
