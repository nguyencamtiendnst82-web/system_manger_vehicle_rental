import { jest } from "@jest/globals";

export const fixtures = [
  ["loaiXe", "loai_xe", "maLoaiXe", 1, {
    tenLoaiXe: "Ô tô 5 chỗ", hangXe: "Toyota", giaThueNgay: "500000.00",
  }, { giaThueNgay: "550000.00" }],
  ["nhanVien", "nhan_vien", "maNV", 2, {
    hoTen: "Nguyễn An", SDT: "0900000001", email: "an@example.test", biKhoa: false,
  }, { biKhoa: true }],
  ["khachHang", "khach_hang", "maKH", 3, {
    hoTen: "Trần Minh", SDT: "0900000002", CCCD: "000000000003",
    xacThuc: "CHO_DUYET", biKhoa: false,
  }, { diaChi: "Đà Nẵng" }],
  ["hopDong", "hop_dong", "maHD", 4, {
    maKH: 3, maXe: 5, maNV: 2,
    ngayThue: new Date("2026-12-14T02:00:00Z"),
    ngayTra: new Date("2026-12-15T02:00:00Z"),
    tienThue: "500000.00", trangThai: "CHO_XAC_NHAN",
  }, { trangThai: "DA_XAC_NHAN" }],
  ["thanhToan", "thanh_toan", "maTT", 6, {
    maHD: 4, soTien: "300000.00", phuongThuc: "CHUYEN_KHOAN",
    ngayTT: new Date("2026-12-13T02:00:00Z"),
  }, { phuongThuc: "TIEN_MAT" }],
  ["hoanTien", "hoan_tien", "maHT", 7, {
    maHD: 4, soTien: "210000.00", lyDo: "Hủy hợp đồng",
    ngayHT: new Date("2026-12-13T08:00:00Z"),
  }, { lyDo: "Hoàn tiền theo chính sách hủy" }],
  ["baoTri", "bao_tri", "maBT", 8, {
    maXe: 5, noiDung: "Thay dầu động cơ", loaiSuKien: "BAO_DUONG",
    ngayBatDau: new Date("2026-12-16"), ngayKetThuc: null,
    chiPhi: "250000.00", trangThai: "DANG_BAO_TRI",
  }, { ngayKetThuc: new Date("2026-12-17"), trangThai: "DA_HOAN_THANH" }],
  ["tinhTrangTraXe", "tinh_trang_tra_xe", "maTinhTrang", 9, {
    maHD: 4, ngayTra: new Date("2026-12-15T02:00:00Z"),
    tinhTrangXe: "Hoạt động bình thường", mucNhienLieu: 75, soKmThucTe: 1200,
  }, { ghiChu: "Đã đối chiếu số km" }],
];

export async function mockService([name, model]) {
  const delegate = {
    create: jest.fn(), findMany: jest.fn(), findUnique: jest.fn(),
    update: jest.fn(), delete: jest.fn(),
  };
  jest.unstable_mockModule("../prismaClient.js", () => ({ prisma: { [model]: delegate } }));
  const service = await import(`../services/${name}.js`);
  beforeEach(() => jest.resetAllMocks());
  return { service, delegate };
}

export function testCrud(service, delegate, [name, , key, id, data, changes]) {
  describe(name, () => {
    const row = { [key]: id, ...data };
    const where = { [key]: id };

    test("create truyền dữ liệu và trả bản ghi đã tạo", async () => {
      delegate.create.mockResolvedValue(row);
      await expect(service.create(data)).resolves.toBe(row);
      expect(delegate.create).toHaveBeenCalledWith({ data });
    });

    test("getAll mặc định sắp xếp tăng dần theo khóa chính", async () => {
      const rows = [row];
      delegate.findMany.mockResolvedValue(rows);
      await expect(service.getAll()).resolves.toBe(rows);
      expect(delegate.findMany).toHaveBeenCalledWith({ orderBy: { [key]: "asc" } });
    });

    test("getAll chuyển tiếp bộ lọc, phân trang và thứ tự tùy chọn", async () => {
      const options = { where, take: 1, skip: 0, orderBy: { [key]: "desc" } };
      delegate.findMany.mockResolvedValue([]);
      await expect(service.getAll(options)).resolves.toEqual([]);
      expect(delegate.findMany).toHaveBeenCalledWith(options);
    });

    test("getById tìm theo khóa chính", async () => {
      delegate.findUnique.mockResolvedValue(row);
      await expect(service.getById(id)).resolves.toBe(row);
      expect(delegate.findUnique).toHaveBeenCalledWith({ where });
    });

    test("getById chuyển tiếp select và giữ nguyên kết quả null", async () => {
      const select = { [key]: true };
      delegate.findUnique.mockResolvedValue(null);
      await expect(service.getById(id, { select })).resolves.toBeNull();
      expect(delegate.findUnique).toHaveBeenCalledWith({ where, select });
    });

    test("update chỉ gửi các trường cần cập nhật", async () => {
      const updated = { ...row, ...changes };
      delegate.update.mockResolvedValue(updated);
      await expect(service.update(id, changes)).resolves.toBe(updated);
      expect(delegate.update).toHaveBeenCalledWith({ where, data: changes });
    });

    test("remove xóa theo khóa chính và trả bản ghi đã xóa", async () => {
      delegate.delete.mockResolvedValue(row);
      await expect(service.remove(id)).resolves.toBe(row);
      expect(delegate.delete).toHaveBeenCalledWith({ where });
    });

    test("remove chuyển tiếp lỗi không tìm thấy bản ghi từ Prisma", async () => {
      const error = Object.assign(new Error("Record not found"), { code: "P2025" });
      delegate.delete.mockRejectedValue(error);
      await expect(service.remove(id)).rejects.toBe(error);
    });
  });
}
