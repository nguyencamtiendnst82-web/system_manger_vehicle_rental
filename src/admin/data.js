const statuses = ["SAN_SANG", "DANG_THUE", "DANG_BAO_TRI", "NGUNG_HOAT_DONG"];
const verification = ["CHO_DUYET", "DA_DUYET", "TU_CHOI"];

function invalid(message) {
  throw Object.assign(new Error(message), { status: 400 });
}

function text(value, label, max, required = false) {
  const result = typeof value === "string" ? value.trim() : "";
  if (result.length > max || (required && !result)) invalid(`${label} không hợp lệ.`);
  return result || null;
}

function integer(value, label, min = 1, max = 2147483647) {
  const result = Number(value);
  if (!Number.isInteger(result) || result < min || result > max) invalid(`${label} không hợp lệ.`);
  return result;
}

function optional(value, parse) {
  return value === "" || value == null ? null : parse(value);
}

function money(value) {
  if (!/^\d{1,13}(\.\d{1,2})?$/.test(String(value))) invalid("Giá và chi phí phải là số không âm, tối đa hai chữ số thập phân.");
  return String(value);
}

function choice(value, choices) {
  if (!choices.includes(value)) invalid("Giá trị lựa chọn không hợp lệ.");
  return value;
}

function date(value) {
  const result = new Date(`${value}T00:00:00.000Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(+result) || result.toISOString().slice(0, 10) !== value) {
    invalid("Ngày không hợp lệ.");
  }
  return result;
}

function link(value) {
  const result = text(value, "Đường dẫn ảnh", 2048);
  if (!result) return null;
  const url = URL.parse(result);
  if (!url || !["http:", "https:"].includes(url.protocol) || url.username || url.password) invalid("Đường dẫn ảnh phải dùng HTTP hoặc HTTPS.");
  return result;
}

const active = (value) => value === true;
const named = (body) => ({ ten: text(body.ten, "Tên", 100, true) });

const resources = {
  vehicles: {
    model: "xe", key: "maXe",
    include: { loai_xe: true, hang: true, bai: true, tienIch: true },
    data(body) {
      const maLoaiXe = integer(body.maLoaiXe, "Loại xe");
      const ids = [...new Set((Array.isArray(body.tienIch) ? body.tienIch : []).map((id) => integer(id, "Tiện ích")))];
      return {
        tenXe: text(body.tenXe, "Tên xe", 120, true),
        bienSoXe: text(body.bienSoXe, "Biển số", 20, true).toUpperCase(),
        maLoaiXe,
        maHang: optional(body.maHang, (id) => integer(id, "Hãng xe")),
        maBai: optional(body.maBai, (id) => integer(id, "Bãi xe")),
        doiXe: optional(body.doiXe, (year) => integer(year, "Đời xe", 1900, 2100)),
        mauXe: text(body.mauXe, "Màu", 50),
        soCho: integer(body.soCho, "Số chỗ", 1, 100),
        nhienLieu: text(body.nhienLieu, "Nhiên liệu", 30),
        anhXe: link(body.anhXe),
        moTa: text(body.moTa, "Mô tả", 10000),
        giaGio: money(body.giaGio || "0"),
        giaNgay: optional(body.giaNgay, money),
        giaCuoiTuan: optional(body.giaCuoiTuan, money),
        giaNgayLe: optional(body.giaNgayLe, money),
        tienCoc: money(body.tienCoc || "0"),
        trangThai: choice(body.trangThai, statuses),
        tienIch: { create: ids.map((maTienIch) => ({ maTienIch })) },
      };
    },
  },
  categories: {
    model: "loai_xe", key: "maLoaiXe",
    data: (body) => ({ tenLoaiXe: text(body.tenLoaiXe, "Tên loại xe", 100, true), giaThueNgay: money(body.giaThueNgay || "0") }),
  },
  brands: { model: "hangXe", key: "id", data: named },
  features: { model: "tienIch", key: "id", data: named },
  locations: {
    model: "baiXe", key: "id",
    data: (body) => ({ ten: text(body.ten, "Tên bãi", 120, true), diaChi: text(body.diaChi, "Địa chỉ", 255, true), hoatDong: active(body.hoatDong) }),
  },
  customers: {
    model: "khach_hang", key: "maKH", updateOnly: true,
    select: { maKH: true, hoTen: true, SDT: true, email: true, anhCCCD: true, anhBangLai: true, xacThuc: true, biKhoa: true },
    data(body) {
      const anhCCCD = link(body.anhCCCD);
      const anhBangLai = link(body.anhBangLai);
      const xacThuc = choice(body.xacThuc, verification);
      if (xacThuc === "DA_DUYET" && (!anhCCCD || !anhBangLai)) invalid("Cần có ảnh giấy tờ tùy thân và bằng lái trước khi duyệt.");
      return { anhCCCD, anhBangLai, xacThuc, biKhoa: active(body.biKhoa) };
    },
  },
  staff: {
    model: "nhan_vien", key: "maNV", updateOnly: true,
    data: (body) => ({ biKhoa: active(body.biKhoa) }),
  },
  history: {
    model: "bao_tri", key: "maBT",
    include: { xe: { select: { bienSoXe: true, tenXe: true } } },
    data(body) {
      const ngayBatDau = date(body.ngayBatDau);
      return {
        maXe: integer(body.maXe, "Xe"),
        loaiSuKien: choice(body.loaiSuKien, ["BAO_DUONG", "DANG_KIEM", "SUA_CHUA"]),
        noiDung: text(body.noiDung, "Nội dung", 10000, true),
        ngayBatDau,
        ngayKetThuc: ngayBatDau,
        chiPhi: money(body.chiPhi || "0"),
        trangThai: "DA_HOAN_THANH",
      };
    },
  },
  vouchers: {
    model: "voucher", key: "id", include: { loaiXe: true },
    data(body) {
      const batDau = date(body.batDau);
      const ketThuc = date(body.ketThuc);
      if (ketThuc < batDau) invalid("Ngày kết thúc phải từ ngày bắt đầu trở đi.");
      const ma = text(body.ma, "Mã giảm giá", 32, true).toUpperCase();
      if (!/^[A-Z0-9_-]+$/.test(ma)) invalid("Mã giảm giá chỉ dùng chữ Latin, số, dấu gạch ngang hoặc gạch dưới.");
      return {
        ma, batDau, ketThuc,
        ten: text(body.ten, "Tên ưu đãi", 120, true),
        phanTram: integer(body.phanTram, "Phần trăm giảm", 1, 100),
        hoatDong: active(body.hoatDong),
        maLoaiXe: optional(body.maLoaiXe, (id) => integer(id, "Loại xe")),
      };
    },
  },
};

export async function manage(db, resource, method, id, body) {
  const config = Object.hasOwn(resources, resource) ? resources[resource] : null;
  if (!config) throw Object.assign(new Error("Không tìm thấy chức năng."), { status: 404 });
  const { model, key, include, select, data, updateOnly } = config;
  const query = { include, select };
  if (method === "GET" && !id) return db[model].findMany({ ...query, orderBy: { [key]: "desc" } });
  if (method === "POST" && !id && !updateOnly) return db[model].create({ ...query, data: data(body) });
  if (method === "PUT" && id) {
    const changes = data(body);
    if (resource === "vehicles") {
      const { tienIch, ...vehicle } = changes;
      return db.$transaction(async (tx) => {
        await tx.xe.update({ where: { maXe: id }, data: vehicle });
        await tx.xeTienIch.deleteMany({ where: { maXe: id } });
        if (tienIch.create.length) {
          await tx.xeTienIch.createMany({ data: tienIch.create.map((item) => ({ ...item, maXe: id })) });
        }
        return tx.xe.findUniqueOrThrow({ where: { maXe: id }, include });
      });
    }
    if (resource === "history") {
      return db.bao_tri.update({ ...query, where: { maBT: id, trangThai: "DA_HOAN_THANH" }, data: changes });
    }
    return db[model].update({ ...query, where: { [key]: id }, data: changes });
  }
  throw Object.assign(new Error("Thao tác không được hỗ trợ."), { status: 405 });
}

const vietnamDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });

export async function dashboard(db, period, year) {
  choice(period, ["day", "month", "year"]);
  year = integer(year, "Năm", 1900, 2100);
  const start = new Date(`${year}-01-01T00:00:00+07:00`);
  const end = new Date(`${year + 1}-01-01T00:00:00+07:00`);
  const range = { gte: start, lt: end };
  const [fleet, payments, refunds, contracts, vehicles] = await db.$transaction([
    db.xe.groupBy({ by: ["trangThai"], _count: { _all: true } }),
    db.thanh_toan.findMany({ where: { ngayTT: range }, select: { ngayTT: true, soTien: true } }),
    db.hoan_tien.findMany({ where: { ngayHT: range }, select: { ngayHT: true, soTien: true } }),
    db.hop_dong.groupBy({
      by: ["maXe"], _count: { _all: true },
      where: { trangThai: { in: ["DANG_THUE", "DA_TRA"] }, ngayThue: range },
    }),
    db.xe.findMany({ select: { maXe: true, loai_xe: { select: { tenLoaiXe: true } } } }),
  ]);
  const revenue = new Map();
  const length = { day: 10, month: 7, year: 4 }[period];
  if (period === "year") revenue.set(String(year), 0n);
  if (period === "month") {
    for (let month = 1; month <= 12; month++) revenue.set(`${year}-${String(month).padStart(2, "0")}`, 0n);
  }
  function record(when, amount, direction) {
    const key = vietnamDate.format(when).slice(0, length);
    const cents = BigInt(amount.toFixed(2).replace(".", ""));
    revenue.set(key, (revenue.get(key) ?? 0n) + direction * cents);
  }
  payments.forEach((item) => record(item.ngayTT, item.soTien, 1n));
  refunds.forEach((item) => record(item.ngayHT, item.soTien, -1n));
  const types = new Map(vehicles.map((row) => [row.maXe, row.loai_xe.tenLoaiXe]));
  const rankings = new Map();
  for (const row of contracts) {
    const name = types.get(row.maXe);
    if (name) rankings.set(name, (rankings.get(name) || 0) + row._count._all);
  }
  return {
    fleet: Object.fromEntries(fleet.map((row) => [row.trangThai, row._count._all])),
    revenue: [...revenue].sort(([a], [b]) => a.localeCompare(b)).map(([label, cents]) => {
      const digits = (cents < 0n ? -cents : cents).toString().padStart(3, "0");
      return { label, amount: `${cents < 0n ? "-" : ""}${digits.slice(0, -2)}.${digits.slice(-2)}` };
    }),
    rankings: [...rankings].sort((a, b) => b[1] - a[1]).slice(0, 5),
  };
}
