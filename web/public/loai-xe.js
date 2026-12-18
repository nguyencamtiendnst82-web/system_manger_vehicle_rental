// web/public/loai-xe.js - Giao diện quản lý loại xe
// Người phụ trách: Ngô Nguyên Ngọc
(() => {
  const root = document.getElementById("tab-loai-xe");
  root.innerHTML = `
    <div class="page-head">
      <h2>Quản lý loại xe</h2>
      <div class="page-actions">
        <button type="button" id="lx-toggle">+ Thêm loại xe</button>
      </div>
    </div>
    <form id="lx-form" class="card grid" hidden>
      <input type="hidden" name="maLoaiXe">
      <label>Tên loại xe<input name="tenLoaiXe" required></label>
      <label>Hãng xe<input name="hangXe" required></label>
      <div class="actions">
        <button id="lx-save">Thêm loại xe</button>
        <button type="button" id="lx-cancel" class="ghost">Hủy</button>
      </div>
    </form>
    <div id="lx-table"></div>`;

  const form = root.querySelector("#lx-form");
  const toggleBtn = root.querySelector("#lx-toggle");
  const saveBtn = root.querySelector("#lx-save");
  const cancelBtn = root.querySelector("#lx-cancel");

  function resetForm() {
    form.reset();
    form.maLoaiXe.value = "";
    saveBtn.textContent = "Thêm loại xe";
    form.hidden = true;
  }

  function openAdd() {
    form.reset();
    form.maLoaiXe.value = "";
    saveBtn.textContent = "Thêm loại xe";
    form.hidden = false;
    form.tenLoaiXe.focus();
  }

  async function loadList() {
    const rows = await App.api("GET", "/api/loai-xe");
    App.renderTable(root.querySelector("#lx-table"), rows, [
      { label: "Mã", get: (r) => r.maLoaiXe },
      { label: "Tên loại xe", get: (r) => r.tenLoaiXe },
      { label: "Hãng xe", get: (r) => r.hangXe },
    ], () => [
      { label: "Sửa", onClick: (r) => {
        form.maLoaiXe.value = r.maLoaiXe;
        form.tenLoaiXe.value = r.tenLoaiXe;
        form.hangXe.value = r.hangXe;
        saveBtn.textContent = "Lưu thay đổi";
        form.hidden = false;
        form.scrollIntoView({ behavior: "smooth" });
      } },
      { label: "Xóa", cls: "danger", onClick: (r) => {
        if (!confirm(`Xóa loại xe ${r.tenLoaiXe}?`)) return;
        App.run(async () => {
          await App.api("DELETE", `/api/loai-xe/${r.maLoaiXe}`);
          resetForm();
          await loadList();
        }, "Đã xóa loại xe");
      } },
    ]);
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = App.formData(form);
    const id = data.maLoaiXe;
    delete data.maLoaiXe;
    App.run(async () => {
      if (id) await App.api("PUT", `/api/loai-xe/${id}`, data);
      else await App.api("POST", "/api/loai-xe", data);
      resetForm();
      await loadList();
    }, id ? "Đã lưu thay đổi" : "Đã thêm loại xe");
  });
  toggleBtn.addEventListener("click", () => {
    if (form.hidden) openAdd();
    else resetForm();
  });
  cancelBtn.addEventListener("click", resetForm);

  App.register("loai-xe", { load: loadList });
})();
