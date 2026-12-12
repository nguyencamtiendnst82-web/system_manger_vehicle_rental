import { fixtures, mockService, testCrud } from "./serviceTestSuite.js";

const fixture = fixtures.find(([name]) => name === "loaiXe");
const { service, delegate } = await mockService(fixture);
testCrud(service, delegate, fixture);
