// web/public/nhan-vien.js - Giao diện quản lý nhân viên: thêm, xóa, tìm kiếm
// Người phụ trách: Hatsady
(() => {
  const root = document.getElementById("tab-nhan-vien");
  root.innerHTML = `
    <div class="page-head">
      <h2>Quản lý nhân viên</h2>
      <div class="page-actions">
        <button type="button" id="nv-toggle">+ Thêm nhân viên</button>
      </div>
    </div>
    <form id="nv-form" class="card grid" hidden>
      <label>Họ tên<input name="hoTen" required></label>
      <label>Số điện thoại<input name="SDT"></label>
      <label>Email<input name="email"></label>
      <div class="actions">
        <button>Thêm nhân viên</button>
        <button type="button" id="nv-cancel" class="ghost">Hủy</button>
      </div>
    </form>
    <div class="bar">
      <input id="nv-search" placeholder="Tìm theo tên, số điện thoại hoặc email" style="min-width:280px">
    </div>
    <div id="nv-table"></div>`;

  const form = root.querySelector("#nv-form");
  const toggleBtn = root.querySelector("#nv-toggle");
  const cancelBtn = root.querySelector("#nv-cancel");
  const search = root.querySelector("#nv-search");
  let timer;

  function render(rows) {
    App.renderTable(root.querySelector("#nv-table"), rows, [
      { label: "Mã", get: (r) => r.maNV },
      { label: "Họ tên", get: (r) => r.hoTen },
      { label: "Số điện thoại", get: (r) => r.SDT },
      { label: "Email", get: (r) => r.email },
    ], () => [
      { label: "Xóa", cls: "danger", onClick: (r) => {
        if (!confirm(`Xóa nhân viên ${r.hoTen}?`)) return;
        App.run(async () => {
          await App.api("DELETE", `/api/nhan-vien/${r.maNV}`);
          await loadList();
        }, "Đã xóa nhân viên");
      } },
    ]);
  }

  // Tìm trên máy chủ bằng hàm searchEmployees (không có từ khóa thì lấy tất cả)
  async function loadList() {
    const q = new URLSearchParams({ keyword: search.value });
    render(await App.api("GET", `/api/nhan-vien?${q}`));
  }

  function closeForm() {
    form.reset();
    form.hidden = true;
  }

  toggleBtn.addEventListener("click", () => {
    if (form.hidden) {
      form.reset();
      form.hidden = false;
      form.hoTen.focus();
    } else {
      closeForm();
    }
  });
  cancelBtn.addEventListener("click", closeForm);

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    App.run(async () => {
      await App.api("POST", "/api/nhan-vien", App.formData(form));
      closeForm();
      await loadList();
    }, "Đã thêm nhân viên");
  });
  search.addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(() => App.run(loadList), 250);
  });

  App.register("nhan-vien", { load: loadList });
})();
