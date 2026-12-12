import { jest } from "@jest/globals";

// Với ESM, phải dùng unstable_mockModule và import file cần test SAU khi mock
jest.unstable_mockModule("../prismaClient.js", () => ({
    prisma: {
        xe: {
            create: jest.fn(),
            findMany: jest.fn(),
            findUnique: jest.fn(),
            update: jest.fn(),
            delete: jest.fn(),
        },
    },
}));

const { prisma } = await import("../prismaClient.js");
const xeCrud = await import("../services/xe.js");

beforeEach(() => {
    jest.clearAllMocks();
});

describe("create", () => {
    test("gọi prisma.xe.create với đúng data và trả về kết quả", async () => {
        // dữ liệu đầu vào
        const data = {
            maLoaiXe: 1,
            bienSoXe: "43A-12345",
            mauXe: "Trắng",
            soKmDaChay: 0,
            trangThai: "SAN_SANG",
            soCho: 5,
        };
        // kết quả mong muốn nhận được từ fn
        const created = { maXe: 1, ...data };
        // giả lập hàm create sẽ trả về kết quả <create>
        prisma.xe.create.mockResolvedValue(created);

        //thực hiện gọi hàm creat bên file cần test

        const result = await xeCrud.create(data);
        // so sánh để biết kết quả trả về có chính xác không

        // kiểm tra tham số đầu vào
        expect(prisma.xe.create).toHaveBeenCalledWith({ data });
        // kiểm tra kết quả đầu ra
        expect(result).toEqual(created);
    });

    test("ném lỗi lên trên khi DB báo lỗi (ví dụ trùng biển số)", async () => {
        prisma.xe.create.mockRejectedValue(new Error("Unique constraint failed"));

        await expect(xeCrud.create({ maLoaiXe: 1, bienSoXe: "43A-12345", soCho: 5 })).rejects.toThrow(
            "Unique constraint failed"
        );
    });
});

describe("getAll", () => {
    test("mặc định sắp xếp theo maXe tăng dần", async () => {
        prisma.xe.findMany.mockResolvedValue([]);

        await xeCrud.getAll();

        expect(prisma.xe.findMany).toHaveBeenCalledWith({ orderBy: { maXe: "asc" } });
    });

    test("options được gộp vào và có thể ghi đè orderBy", async () => {
        prisma.xe.findMany.mockResolvedValue([]);

        await xeCrud.getAll({ where: { soCho: 7 }, orderBy: { maXe: "desc" } });

        expect(prisma.xe.findMany).toHaveBeenCalledWith({
            where: { soCho: 7 },
            orderBy: { maXe: "desc" },
        });
    });
});

describe("getById", () => {
    test("tìm theo maXe", async () => {
        const xe = { maXe: 5 };
        prisma.xe.findUnique.mockResolvedValue(xe);

        const result = await xeCrud.getById(5);

        expect(prisma.xe.findUnique).toHaveBeenCalledWith({ where: { maXe: 5 } });
        expect(result).toBe(xe);
    });

    test("truyền thêm options (ví dụ include)", async () => {
        prisma.xe.findUnique.mockResolvedValue(null);

        await xeCrud.getById(5, { include: { loai_xe: true } });

        expect(prisma.xe.findUnique).toHaveBeenCalledWith({
            where: { maXe: 5 },
            include: { loai_xe: true },
        });
    });

    test("trả về null khi không tìm thấy", async () => {
        prisma.xe.findUnique.mockResolvedValue(null);

        await expect(xeCrud.getById(999)).resolves.toBeNull();
    });
});

describe("getByLicensePlate", () => {
    test("tìm theo biển số và kèm loại xe", async () => {
        prisma.xe.findUnique.mockResolvedValue({ maXe: 1 });

        await xeCrud.getByLicensePlate("43A-12345");

        expect(prisma.xe.findUnique).toHaveBeenCalledWith({
            where: { bienSoXe: "43A-12345" },
            include: { loai_xe: true },
        });
    });
});

describe("getByStatus", () => {
    test("lọc theo trạng thái, kèm loại xe, sắp xếp theo maXe", async () => {
        prisma.xe.findMany.mockResolvedValue([]);

        await xeCrud.getByStatus("SAN_SANG");

        expect(prisma.xe.findMany).toHaveBeenCalledWith({
            where: { trangThai: "SAN_SANG" },
            include: { loai_xe: true },
            orderBy: { maXe: "asc" },
        });
    });
});

describe("update", () => {
    test("chỉ cập nhật các trường được truyền vào", async () => {
        prisma.xe.update.mockResolvedValue({ maXe: 3, mauXe: "Đen" });

        const result = await xeCrud.update(3, { mauXe: "Đen" });

        expect(prisma.xe.update).toHaveBeenCalledWith({
            where: { maXe: 3 },
            data: { mauXe: "Đen" },
        });
        expect(result.mauXe).toBe("Đen");
    });

    test("ném lỗi khi xe không tồn tại", async () => {
        prisma.xe.update.mockRejectedValue(new Error("Record to update not found"));

        await expect(xeCrud.update(999, { mauXe: "Đỏ" })).rejects.toThrow(
            "Record to update not found"
        );
    });
});

describe("updateStatus", () => {
    test("chỉ đổi trường trangThai", async () => {
        prisma.xe.update.mockResolvedValue({ maXe: 3, trangThai: "DANG_THUE" });

        await xeCrud.updateStatus(3, "DANG_THUE");

        expect(prisma.xe.update).toHaveBeenCalledWith({
            where: { maXe: 3 },
            data: { trangThai: "DANG_THUE" },
        });
    });
});

describe("remove", () => {
    test("xóa theo maXe", async () => {
        prisma.xe.delete.mockResolvedValue({ maXe: 7 });

        const result = await xeCrud.remove(7);

        expect(prisma.xe.delete).toHaveBeenCalledWith({ where: { maXe: 7 } });
        expect(result).toEqual({ maXe: 7 });
    });

    test("ném lỗi khi vướng khóa ngoại (xe đã có hợp đồng/phiếu bảo trì)", async () => {
        prisma.xe.delete.mockRejectedValue(new Error("Foreign key constraint failed"));

        await expect(xeCrud.remove(7)).rejects.toThrow("Foreign key constraint failed");
    });
});
