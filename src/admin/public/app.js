const $ = (selector) => document.querySelector(selector);
const statuses = {
  SAN_SANG: "Sẵn sàng", DANG_THUE: "Đang được thuê",
  DANG_BAO_TRI: "Đang bảo trì", NGUNG_HOAT_DONG: "Ngừng kinh doanh",
};
const verification = { CHO_DUYET: "Chờ duyệt", DA_DUYET: "Đã duyệt", TU_CHOI: "Từ chối" };
const events = { BAO_DUONG: "Bảo dưỡng", DANG_KIEM: "Đăng kiểm", SUA_CHUA: "Sửa chữa" };
const root = $("#content");
const editor = $("#editor");
const form = $("#edit-form");
const add = $("#add");
const formatter = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 2 });
const money = (value) => value == null ? "—" : formatter.format(value);
const date = (value) => value ? value.slice(0, 10) : "";

function element(tag, content, className) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content instanceof Node) node.append(content);
  else if (content != null) node.textContent = content;
  return node;
}

function field(key, label, type = "text", options = {}) {
  return { key, label, type, ...options };
}

function pill(label, tone) {
  const node = element("span", label, "pill");
  node.dataset.tone = tone || "";
  return node;
}

function safeUrl(value) {
  const url = value && URL.parse(value);
  return url && ["https:", "http:"].includes(url.protocol) ? url.href : null;
}

function documentLink(value, label) {
  const href = safeUrl(value);
  if (!href) return "Chưa có ảnh";
  const node = element("a", label);
  node.href = href;
  node.target = "_blank";
  node.rel = "noopener noreferrer";
  return node;
}

function vehicleCell(row) {
  const cell = element("div", null, "vehicle-cell");
  const href = safeUrl(row.anhXe);
  if (href) {
    const img = element("img");
    img.src = href;
    img.alt = "";
    img.loading = "lazy";
    img.addEventListener("error", () => img.remove());
    cell.append(img);
  }
  const label = element("div", element("strong", row.tenXe || row.loai_xe.tenLoaiXe));
  label.append(element("div", row.bienSoXe, "muted"));
  cell.append(label);
  return cell;
}

const pages = {
  vehicles: {
    title: "Phương tiện", singular: "xe", key: "maXe",
    subtitle: "Quản lý thông tin, giá thuê và trạng thái đội xe.",
    dependencies: ["categories", "brands", "locations", "features"],
    fields: [
      field("tenXe", "Tên xe", "text", { required: true, max: 120 }), field("bienSoXe", "Biển số", "text", { required: true, max: 20 }),
      field("maLoaiXe", "Loại phương tiện", "select", { source: "categories", required: true }),
      field("maHang", "Hãng xe", "select", { source: "brands" }),
      field("doiXe", "Đời xe", "number", { min: 1900, maxValue: 2100 }),
      field("mauXe", "Màu sắc", "text", { max: 50 }),
      field("soCho", "Số chỗ ngồi", "number", { min: 1, maxValue: 100, required: true }),
      field("nhienLieu", "Nhiên liệu", "select", { choices: ["Xăng", "Dầu", "Điện", "Hybrid", "Khác"] }),
      field("trangThai", "Trạng thái", "select", { choices: statuses, initial: "SAN_SANG", required: true }),
      field("maBai", "Bãi xe / chi nhánh", "select", { source: "locations" }),
      field("giaGio", "Giá theo giờ (₫)", "money"),
      field("giaNgay", "Giá theo ngày (₫)", "money", { placeholder: "Dùng giá mặc định của loại xe" }),
      field("giaCuoiTuan", "Giá cuối tuần (₫)", "money"),
      field("giaNgayLe", "Giá ngày lễ (₫)", "money"),
      field("tienCoc", "Tiền đặt cọc (₫)", "money"),
      field("anhXe", "Đường dẫn ảnh xe", "url", { wide: true, max: 2048 }),
      field("moTa", "Mô tả chi tiết", "textarea", { wide: true, max: 10000 }),
      field("tienIch", "Tiện ích", "checks", { wide: true, source: "features" }),
    ],
    columns: [
      ["Xe", vehicleCell],
      ["Loại / hãng", (r) => [r.loai_xe.tenLoaiXe, r.hang?.ten || r.loai_xe.hangXe].filter(Boolean).join(" · ")],
      ["Giá ngày", (r) => money(r.giaNgay ?? r.loai_xe.giaThueNgay)],
      ["Bãi xe", (r) => r.bai?.ten],
      ["Trạng thái", (r) => pill(statuses[r.trangThai], { DANG_THUE: "blue", DANG_BAO_TRI: "warm", NGUNG_HOAT_DONG: "neutral" }[r.trangThai])],
    ],
  },
  categories: {
    title: "Danh mục & hãng xe", singular: "loại xe", key: "maLoaiXe",
    fields: [field("tenLoaiXe", "Tên loại xe", "text", { required: true, max: 100 }), field("giaThueNgay", "Giá ngày mặc định (₫)", "money")],
    columns: [["Loại xe", (r) => r.tenLoaiXe], ["Giá ngày mặc định", (r) => money(r.giaThueNgay)]],
  },
  brands: {
    title: "Danh mục & hãng xe", singular: "hãng xe", key: "id",
    fields: [field("ten", "Tên hãng xe", "text", { required: true, max: 100 })],
    columns: [["Hãng xe", (r) => r.ten]],
  },
  features: {
    title: "Danh mục & hãng xe", singular: "tiện ích", key: "id",
    fields: [field("ten", "Tên tiện ích", "text", { required: true, max: 100 })],
    columns: [["Tiện ích", (r) => r.ten]],
  },
  customers: {
    title: "Khách hàng & nhân viên", singular: "hồ sơ khách hàng", key: "maKH", updateOnly: true,
    fields: [
      field("anhCCCD", "Đường dẫn ảnh CMND/CCCD", "url", { wide: true, max: 2048, preview: true }),
      field("anhBangLai", "Đường dẫn ảnh bằng lái", "url", { wide: true, max: 2048, preview: true }),
      field("xacThuc", "Xác thực hồ sơ", "select", { required: true, choices: verification }),
      field("biKhoa", "Khóa hồ sơ", "checkbox"),
    ],
    columns: [
      ["Khách hàng", (r) => r.hoTen], ["Điện thoại", (r) => r.SDT], ["Email", (r) => r.email],
      ["Xác thực", (r) => pill(verification[r.xacThuc], r.xacThuc === "DA_DUYET" ? "" : "warm")],
      ["Hoạt động", (r) => r.biKhoa ? pill("Đã khóa", "neutral") : pill("Hoạt động")],
    ],
  },
  staff: {
    title: "Khách hàng & nhân viên", singular: "hồ sơ nhân viên", key: "maNV", updateOnly: true,
    fields: [field("biKhoa", "Khóa hồ sơ", "checkbox")],
    columns: [["Nhân viên", (r) => r.hoTen], ["Điện thoại", (r) => r.SDT], ["Email", (r) => r.email], ["Hoạt động", (r) => r.biKhoa ? pill("Đã khóa", "neutral") : pill("Hoạt động")]],
  },
  locations: {
    title: "Bãi xe & hồ sơ xe", singular: "bãi xe", key: "id",
    fields: [
      field("ten", "Tên bãi / chi nhánh", "text", { required: true, max: 120 }),
      field("diaChi", "Địa chỉ", "text", { required: true, max: 255 }),
      field("hoatDong", "Đang hoạt động", "checkbox", { initial: true }),
    ],
    columns: [["Bãi xe", (r) => r.ten], ["Địa chỉ", (r) => r.diaChi], ["Trạng thái", (r) => r.hoatDong ? pill("Hoạt động") : pill("Ngừng hoạt động", "neutral")]],
  },
  history: {
    title: "Bãi xe & hồ sơ xe", singular: "hồ sơ xe", key: "maBT", dependencies: ["vehicles"],
    canEdit: (r) => r.trangThai === "DA_HOAN_THANH",
    fields: [
      field("maXe", "Xe", "select", { source: "vehicles", required: true }),
      field("loaiSuKien", "Loại hồ sơ", "select", { choices: events, required: true, initial: "BAO_DUONG" }),
      field("ngayBatDau", "Ngày thực hiện", "date", { required: true }),
      field("chiPhi", "Chi phí (₫)", "money"),
      field("noiDung", "Nội dung", "textarea", { wide: true, required: true, max: 10000 }),
    ],
    columns: [
      ["Xe", (r) => [r.xe?.bienSoXe, r.xe?.tenXe].filter(Boolean).join(" · ")],
      ["Loại hồ sơ", (r) => events[r.loaiSuKien]], ["Ngày", (r) => date(r.ngayBatDau)],
      ["Nội dung", (r) => r.noiDung], ["Chi phí", (r) => money(r.chiPhi)],
    ],
  },
  vouchers: {
    title: "Khuyến mãi", singular: "mã giảm giá", key: "id", dependencies: ["categories"],
    fields: [
      field("ma", "Mã giảm giá", "text", { required: true, max: 32 }),
      field("ten", "Tên ưu đãi", "text", { required: true, max: 120 }),
      field("phanTram", "Giảm giá (%)", "number", { min: 1, maxValue: 100, required: true }),
      field("maLoaiXe", "Loại xe áp dụng", "select", { source: "categories", placeholder: "Tất cả loại xe" }),
      field("batDau", "Ngày bắt đầu", "date", { required: true }),
      field("ketThuc", "Ngày kết thúc", "date", { required: true }),
      field("hoatDong", "Bật chương trình", "checkbox", { initial: true }),
    ],
    columns: [
      ["Mã", (r) => r.ma], ["Ưu đãi", (r) => `${r.ten} · ${r.phanTram}%`],
      ["Áp dụng", (r) => r.loaiXe?.tenLoaiXe || "Tất cả loại xe"],
      ["Hiệu lực", (r) => `${date(r.batDau)} – ${date(r.ketThuc)}`],
      ["Trạng thái", (r) => r.hoatDong ? pill("Đã bật") : pill("Vô hiệu hóa", "neutral")],
    ],
  },
  dashboard: { title: "Tổng quan & báo cáo", subtitle: "Tình trạng đội xe và số liệu giao dịch đã ghi nhận." },
};

const groups = [
  { categories: "Loại phương tiện", brands: "Hãng xe", features: "Tiện ích" },
  { customers: "Khách hàng", staff: "Nhân viên" },
  { locations: "Bãi xe / chi nhánh", history: "Lịch sử bảo dưỡng & đăng kiểm" },
];
let current;
let navigation = 0;
let edit;

async function api(path, options) {
  const response = await fetch(`/api/${path}`, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Không thể tải dữ liệu.");
  return data;
}

function message(text, error = false) {
  const notice = $("#notice");
  notice.textContent = text;
  notice.hidden = !text;
  notice.classList.toggle("error", error);
}

function table(columns, rows, action) {
  const wrap = element("div", null, "table-wrap");
  if (!rows.length) return element("p", "Không có bản ghi phù hợp.", "empty muted");
  const grid = element("table");
  const header = grid.createTHead().insertRow();
  for (const [label] of columns) header.append(element("th", label));
  if (action) header.append(element("th", "Thao tác"));
  const body = grid.createTBody();
  for (const row of rows) {
    const tr = body.insertRow();
    for (const [, render] of columns) tr.append(element("td", render(row) ?? "—"));
    if (action) tr.append(element("td", action(row)));
  }
  wrap.append(grid);
  return wrap;
}

function choices(spec, refs) {
  if (spec.source) return refs[spec.source].map((row) => [
    row[pages[spec.source].key], row.ten || row.tenLoaiXe || `${row.bienSoXe} · ${row.tenXe || row.loai_xe.tenLoaiXe}`,
  ]);
  if (Array.isArray(spec.choices)) return spec.choices.map((value) => [value, value]);
  return Object.entries(spec.choices);
}

function openEditor(page, row, refs) {
  edit = { page, row };
  const config = pages[page];
  $("#editor-title").textContent = `${row ? "Cập nhật" : "Thêm"} ${config.singular}${row?.hoTen ? ` · ${row.hoTen}` : ""}`;
  $("#form-error").hidden = true;
  const fields = $("#fields");
  fields.replaceChildren();
  for (const spec of config.fields) {
    const value = row?.[spec.key] ?? spec.initial ?? "";
    if (spec.type === "checks") {
      const group = element("fieldset", element("legend", spec.label), "field wide");
      const options = element("div", null, "checks");
      for (const [id, label] of choices(spec, refs)) {
        const input = element("input");
        input.type = "checkbox";
        input.name = spec.key;
        input.value = id;
        input.checked = Array.isArray(value) && value.some((item) => item.maTienIch === id);
        const option = element("label", input);
        option.append(` ${label}`);
        options.append(option);
      }
      if (!options.children.length) options.append("Chưa có tiện ích trong danh mục.");
      group.append(options);
      fields.append(group);
      continue;
    }
    const wrapper = element("div", null, spec.wide ? "field wide" : "field");
    const label = element("label", spec.label);
    const input = element(["select", "textarea"].includes(spec.type) ? spec.type : "input");
    input.name = spec.key;
    input.id = `edit-${spec.key}`;
    label.htmlFor = input.id;
    if (spec.type === "select") {
      const blank = element("option", spec.placeholder || "Chọn…");
      blank.value = "";
      input.append(blank);
      for (const [id, name] of choices(spec, refs)) {
        const option = element("option", name);
        option.value = id;
        input.append(option);
      }
    } else if (input.tagName === "INPUT") input.type = spec.type === "money" ? "number" : spec.type;
    input.required = !!spec.required;
    if (spec.max) input.maxLength = spec.max;
    if (spec.placeholder) input.placeholder = spec.placeholder;
    if (spec.min != null) input.min = spec.min;
    if (spec.maxValue != null) input.max = spec.maxValue;
    if (spec.type === "money") {
      input.min = "0";
      input.step = "0.01";
    }
    if (spec.type === "checkbox") input.checked = value === true;
    else input.value = spec.type === "date" ? date(value) : value;
    wrapper.append(label, input);
    if (spec.preview) {
      const preview = element("div");
      const update = () => preview.replaceChildren(documentLink(input.value, "Mở ảnh để kiểm tra"));
      input.addEventListener("input", update);
      update();
      wrapper.append(preview);
    }
    fields.append(wrapper);
  }
  editor.showModal();
}

function vehicleStats(rows) {
  return stats([
    ["Tổng số xe", rows.length],
    ...Object.entries(statuses).map(([key, label]) => [label, rows.filter((row) => row.trangThai === key).length]),
  ]);
}

function stats(items) {
  const panel = element("div", null, "stats");
  for (const [label, value] of items) {
    const card = element("div", element("span", label, "muted"), "stat");
    card.append(element("strong", value));
    panel.append(card);
  }
  return panel;
}

function renderList(page, rows, refs) {
  const config = pages[page];
  const panel = element("section", null, "panel");
  const toolbar = element("div", null, "toolbar");
  const search = element("input");
  search.type = "search";
  search.placeholder = "Tìm trong danh sách";
  search.setAttribute("aria-label", search.placeholder);
  const status = element("select");
  status.setAttribute("aria-label", "Lọc theo trạng thái xe");
  for (const [key, name] of [["", "Tất cả trạng thái"], ...Object.entries(statuses)]) {
    const option = element("option", name);
    option.value = key;
    status.append(option);
  }
  toolbar.append(search);
  if (page === "vehicles") toolbar.append(status);
  const list = element("div");
  panel.append(toolbar, list);
  function searchText(row) {
    if (page === "vehicles") {
      return [row.tenXe, row.bienSoXe, row.loai_xe.tenLoaiXe, row.hang?.ten ?? row.loai_xe.hangXe, row.bai?.ten, statuses[row.trangThai]]
        .join(" ").toLocaleLowerCase("vi");
    }
    return config.columns.map(([, render]) => {
      const value = render(row);
      return value instanceof Node ? value.textContent : value;
    }).join(" ").toLocaleLowerCase("vi");
  }
  const update = () => {
    const term = search.value.trim().toLocaleLowerCase("vi");
    const filtered = rows.filter((r) => (!term || searchText(r).includes(term))
      && (page !== "vehicles" || !status.value || r.trangThai === status.value));
    list.replaceChildren(table(config.columns, filtered, (row) => {
      if (config.canEdit && !config.canEdit(row)) return "Chỉ xem";
      const button = element("button", config.updateOnly ? "Quản lý" : "Sửa");
      button.addEventListener("click", () => openEditor(page, row, refs));
      return button;
    }));
  };
  search.addEventListener("input", update);
  status.addEventListener("change", update);
  update();
  root.replaceChildren(...(page === "vehicles" ? [vehicleStats(rows)] : []), panel);
  if (!config.updateOnly) {
    add.hidden = false;
    add.textContent = `+ Thêm ${config.singular}`;
    add.onclick = () => openEditor(page, null, refs);
  }
}

let reportYear = new Intl.DateTimeFormat("en", { year: "numeric", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
let reportPeriod = "month";

async function renderReport(token) {
  const toolbar = element("form", null, "toolbar");
  const period = element("select");
  const year = element("input");
  period.setAttribute("aria-label", "Kỳ báo cáo");
  year.setAttribute("aria-label", "Năm báo cáo");
  year.type = "number";
  year.min = "1900";
  year.max = "2100";
  year.required = true;
  year.value = reportYear;
  for (const [key, label] of [["day", "Theo ngày"], ["month", "Theo tháng"], ["year", "Theo năm"]]) {
    const option = element("option", label);
    option.value = key;
    period.append(option);
  }
  period.value = reportPeriod;
  toolbar.append(year, period, element("button", "Xem báo cáo"));
  toolbar.addEventListener("submit", (event) => {
    event.preventDefault();
    reportYear = year.value;
    reportPeriod = period.value;
    navigate();
  });
  const data = await api(`dashboard?year=${reportYear}&period=${reportPeriod}`);
  if (token !== navigation) return;
  const { fleet } = data;
  const total = Object.values(fleet).reduce((sum, count) => sum + count, 0);
  const percent = (value) => new Intl.NumberFormat("vi-VN", { style: "percent", maximumFractionDigits: 1 }).format(total ? value / total : 0);
  const summary = stats([
    ["Tổng số xe", total], ["Đang được thuê", percent(fleet.DANG_THUE || 0)],
    ["Sẵn sàng cho thuê", percent(fleet.SAN_SANG || 0)],
    ["Bảo trì / ngừng kinh doanh", percent((fleet.DANG_BAO_TRI || 0) + (fleet.NGUNG_HOAT_DONG || 0))],
  ]);
  const revenue = element("section", element("h2", "Doanh thu thực thu"), "panel");
  revenue.append(table([["Kỳ", (r) => r.label], ["Đã thu trừ hoàn tiền", (r) => money(r.amount)]], data.revenue));
  const ranking = element("section", element("h2", "Loại xe được thuê nhiều nhất"), "panel");
  ranking.append(table([["Loại xe", (r) => r[0]], ["Lượt thuê", (r) => r[1]]], data.rankings));
  root.replaceChildren(summary, toolbar, ranking, revenue);
}

async function navigate(success = "") {
  const requested = location.hash.slice(1);
  const page = Object.hasOwn(pages, requested) ? requested : "vehicles";
  current = page;
  const config = pages[page];
  const token = ++navigation;
  const group = groups.find((item) => Object.hasOwn(item, page));
  const tabs = $("#tabs");
  tabs.replaceChildren();
  tabs.hidden = !group;
  if (group) {
    for (const [key, title] of Object.entries(group)) {
      const link = element("a", title);
      link.href = `#${key}`;
      if (key === page) link.setAttribute("aria-current", "page");
      tabs.append(link);
    }
  }
  const navKey = group ? Object.keys(group)[0] : page;
  document.querySelectorAll("nav a").forEach((item) => {
    if (item.hash === `#${navKey}`) item.setAttribute("aria-current", "page");
    else item.removeAttribute("aria-current");
  });
  $("#title").textContent = config.title;
  $("#subtitle").textContent = config.subtitle || "";
  $("#subtitle").hidden = !config.subtitle;
  add.hidden = true;
  message(success);
  root.replaceChildren(element("p", "Đang tải dữ liệu…", "muted"));
  try {
    if (page === "dashboard") return await renderReport(token);
    const deps = config.dependencies || [];
    const [rows, ...lists] = await Promise.all([page, ...deps].map((name) => api(name)));
    if (token === navigation) renderList(page, rows, Object.fromEntries(deps.map((name, index) => [name, lists[index]])));
  } catch (error) {
    if (token !== navigation) return;
    const retry = element("button", "Thử lại");
    retry.addEventListener("click", () => navigate());
    root.replaceChildren(retry);
    message(error.message, true);
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const { page, row } = edit;
  const config = pages[page];
  const formData = new FormData(form);
  const body = Object.fromEntries(config.fields.map((spec) => {
    if (spec.type === "checks") return [spec.key, formData.getAll(spec.key)];
    if (spec.type === "checkbox") return [spec.key, formData.has(spec.key)];
    return [spec.key, formData.get(spec.key)];
  }));
  const submit = form.querySelector("[type=submit]");
  submit.disabled = true;
  $("#form-error").hidden = true;
  try {
    await api(row ? `${page}/${row[config.key]}` : page, {
      method: row ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    editor.close();
    if (current === page) await navigate("Đã lưu thay đổi.");
  } catch (error) {
    $("#form-error").textContent = error.message;
    $("#form-error").hidden = false;
  } finally {
    submit.disabled = false;
  }
});

for (const selector of ["#close", "#cancel"]) {
  $(selector).addEventListener("click", () => {
    if (!form.querySelector("[type=submit]").disabled) editor.close();
  });
}
editor.addEventListener("cancel", (event) => {
  if (form.querySelector("[type=submit]").disabled) event.preventDefault();
});
window.addEventListener("hashchange", () => navigate());
navigate();
