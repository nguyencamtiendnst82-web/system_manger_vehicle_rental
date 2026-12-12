import { fixtures, mockService, testCrud } from "./serviceTestSuite.js";

const fixture = fixtures.find(([name]) => name === "baoTri");
const { service, delegate } = await mockService(fixture);
testCrud(service, delegate, fixture);

test("baoTri.getByVehicle lọc theo khóa ngoại và sắp xếp đúng", async () => {
  const [, , primaryKey, id, data] = fixture;
  const rows = [{ [primaryKey]: id, ...data }];
  delegate.findMany.mockResolvedValue(rows);
  await expect(service.getByVehicle(data.maXe)).resolves.toBe(rows);
  expect(delegate.findMany).toHaveBeenCalledWith({
    where: { maXe: data.maXe }, orderBy: { maBT: "desc" },
  });
});
