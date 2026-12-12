import { fixtures, mockService, testCrud } from "./serviceTestSuite.js";

const fixture = fixtures.find(([name]) => name === "thanhToan");
const { service, delegate } = await mockService(fixture);
testCrud(service, delegate, fixture);

test("thanhToan.getByContract lọc theo khóa ngoại và sắp xếp đúng", async () => {
  const [, , primaryKey, id, data] = fixture;
  const rows = [{ [primaryKey]: id, ...data }];
  delegate.findMany.mockResolvedValue(rows);
  await expect(service.getByContract(data.maHD)).resolves.toBe(rows);
  expect(delegate.findMany).toHaveBeenCalledWith({
    where: { maHD: data.maHD }, orderBy: { ngayTT: "asc" },
  });
});
