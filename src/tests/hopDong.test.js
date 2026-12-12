import { fixtures, mockService, testCrud } from "./serviceTestSuite.js";

const fixture = fixtures.find(([name]) => name === "hopDong");
const { service, delegate } = await mockService(fixture);
testCrud(service, delegate, fixture);

const customer = { maKH: 3, ...fixtures[2][4] };
const contract = { maHD: 4, ...fixtures[3][4] };

describe("hopDong – truy vấn chuyên biệt", () => {
  const xe = { maXe: 5, maLoaiXe: 1, bienSoXe: "43A-14567", soCho: 5 };

  test("getDetail yêu cầu đầy đủ các quan hệ của hợp đồng", async () => {
    const detail = {
      ...contract, khach_hang: customer, xe, nhan_vien: { maNV: 2, ...fixtures[1][4] },
      thanh_toan: [], hoan_tien: [], tinh_trang_tra_xe: null,
    };
    delegate.findUnique.mockResolvedValue(detail);
    await expect(service.getDetail(contract.maHD)).resolves.toBe(detail);
    expect(delegate.findUnique).toHaveBeenCalledWith({
      where: { maHD: contract.maHD },
      include: {
        khach_hang: true, xe: true, nhan_vien: true, thanh_toan: true,
        hoan_tien: true, tinh_trang_tra_xe: true,
      },
    });
  });

  test("getByCustomer lọc theo khách và trả hợp đồng mới trước", async () => {
    const rows = [{ ...contract, xe }];
    delegate.findMany.mockResolvedValue(rows);
    await expect(service.getByCustomer(customer.maKH)).resolves.toBe(rows);
    expect(delegate.findMany).toHaveBeenCalledWith({
      where: { maKH: customer.maKH }, include: { xe: true }, orderBy: { ngayThue: "desc" },
    });
  });

  test("getByStatus lọc theo enum trạng thái và kèm khách, xe", async () => {
    const rows = [{ ...contract, khach_hang: customer, xe }];
    delegate.findMany.mockResolvedValue(rows);
    await expect(service.getByStatus(contract.trangThai)).resolves.toBe(rows);
    expect(delegate.findMany).toHaveBeenCalledWith({
      where: { trangThai: contract.trangThai },
      include: { khach_hang: true, xe: true }, orderBy: { maHD: "asc" },
    });
  });
});
