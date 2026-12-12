import { fixtures, mockService, testCrud } from "./serviceTestSuite.js";

const fixture = fixtures.find(([name]) => name === "khachHang");
const { service, delegate } = await mockService(fixture);
testCrud(service, delegate, fixture);

const customer = { maKH: 3, ...fixtures[2][4] };

describe("khachHang – truy vấn chuyên biệt", () => {
  test("getByCCCD tìm theo trường duy nhất", async () => {
    delegate.findUnique.mockResolvedValue(customer);
    await expect(service.getByCCCD(customer.CCCD)).resolves.toBe(customer);
    expect(delegate.findUnique).toHaveBeenCalledWith({ where: { CCCD: customer.CCCD } });
  });

  test("searchByName tìm theo một phần họ tên", async () => {
    const rows = [customer];
    delegate.findMany.mockResolvedValue(rows);
    await expect(service.searchByName("Minh")).resolves.toBe(rows);
    expect(delegate.findMany).toHaveBeenCalledWith({
      where: { hoTen: { contains: "Minh" } },
      orderBy: { maKH: "asc" },
    });
  });
});
