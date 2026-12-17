// web/public/nhan-vien.js - Giao diện quản lý nhân viên: thêm, xóa, tìm kiếm
// Người phụ trách: Hatsady
(() => {
  const root = document.getElementById("tab-nhan-vien");
  root.innerHTML = `
    <h2>Quản lý nhân viên</h2>
    <form id="nv-form" class="card grid">
      <label>Họ tên<input name="hoTen" required></label>
      <label>Số điện thoại<input name="SDT"></label>
      <label>Email<input name="email"></label>
      <div class="actions"><button>Thêm nhân viên</button></div>
    </form>
    <div class="bar">
      <input id="nv-search" placeholder="Tìm theo tên, số điện thoại hoặc email" style="min-width:280px">
    </div>
    <div id="nv-table"></div>`;

  const form = root.querySelector("#nv-form");
  const search = root.querySelector("#nv-search");
  let all = [];

  // Bỏ dấu và chữ hoa để tìm "binh" ra "Bình"
  const norm = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();

  function render() {
    const kw = norm(search.value.trim());
    const rows = kw ? all.filter((r) => norm(`${r.hoTen} ${r.SDT} ${r.email}`).includes(kw)) : all;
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

  async function loadList() {
    all = await App.api("GET", "/api/nhan-vien");
    render();
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    App.run(async () => {
      await App.api("POST", "/api/nhan-vien", App.formData(form));
      form.reset();
      await loadList();
    }, "Đã thêm nhân viên");
  });
  search.addEventListener("input", render);

  App.register("nhan-vien", { load: loadList });
})();
