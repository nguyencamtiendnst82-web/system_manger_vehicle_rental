import { jest, describe, test, expect, beforeEach, afterEach } from '@jest/globals';

// File này kiểm tra nghiệp vụ Quản lý (xe, bảo trì, thống kê xe) bằng Jest; Prisma được thay bằng mock nên không cần MySQL.
// =====================================================
// GIA LAP PRISMA CLIENT (MOCK OBJECTS)
// Khong ket noi den co so du lieu MySQL that
// =====================================================

const prisma = {
    $transaction: jest.fn(),
    hop_dong: {
        findMany: jest.fn(),
        groupBy: jest.fn(),
    },
    xe: {
        findMany: jest.fn(),
        groupBy: jest.fn(),
    },
    bao_tri: {
        groupBy: jest.fn(),
    },
};

// Gia lap doi tuong transaction tx
const tx = {
    $queryRaw: jest.fn(),
    xe: { findUnique: jest.fn(), update: jest.fn() },
    hop_dong: {
        findFirst: jest.fn(),
    },
    bao_tri: {
        findUnique: jest.fn(),
        create: jest.fn(),
        updateMany: jest.fn(),
        count: jest.fn(),
    },
};

// Mock module prismaClient truoc khi import chucnang.js
jest.unstable_mockModule('../prismaClient.js', () => ({
    prisma,
}));

const {
    startMaintenance,
    completeMaintenance,
    findAvailableVehicles,
    countVehiclesByStatus,
    getMaintenanceCostByVehicle,
    getMostRentedVehicles,
} = await import('../chucnang.js');

// Dat lai mock + gia tri mac dinh "moi thu hop le" truoc moi test
beforeEach(() => {
    jest.resetAllMocks();
    prisma.$transaction.mockImplementation(async (callback) => callback(tx));

    tx.xe.findUnique.mockResolvedValue({
        maXe: 1,
        trangThai: 'SAN_SANG',
        soKmDaChay: 1000,
    });
    tx.hop_dong.findFirst.mockResolvedValue(null);
    tx.bao_tri.updateMany.mockResolvedValue({ count: 1 });
    tx.bao_tri.count.mockResolvedValue(0);
});

afterEach(() => {
    jest.useRealTimers();
});

// =====================================================
// 1. BAO TRI
// =====================================================
// Nhóm này kiểm tra: Unit Test - Bao tri xe (startMaintenance & completeMaintenance).
describe('Unit Test - Bao tri xe (startMaintenance & completeMaintenance)', () => {
    // Mục tiêu: kiểm tra "UT21 - Tu choi bao tri neu xe dang duoc thue" | Mong đợi: báo lỗi: Xe đang được thuê, không thể bảo trì lúc này và không ghi dữ liệu.
    test('UT21 - Tu choi bao tri neu xe dang duoc thue', async () => {
        jest.useFakeTimers({ now: new Date('2026-11-17T12:00:00Z') });
        tx.xe.findUnique.mockResolvedValue({ maXe: 1, trangThai: 'DANG_THUE' });
        await expect(startMaintenance(1, 'Thay nhot')).rejects.toThrow('Xe đang được thuê, không thể bảo trì lúc này');
        expect(tx.bao_tri.create).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "UT22 - Bat dau bao tri thanh cong chuyen xe sang DANG_BAO_TRI" | Mong đợi: gọi Prisma với đúng dữ liệu.
    test('UT22 - Bat dau bao tri thanh cong chuyen xe sang DANG_BAO_TRI', async () => {
        tx.bao_tri.create.mockResolvedValue({ maBT: 5, trangThai: 'DANG_BAO_TRI' });
        const ketQua = await startMaintenance(1, 'Thay nhot', 300000);
        expect(tx.xe.update).toHaveBeenCalledWith({ where: { maXe: 1 }, data: { trangThai: 'DANG_BAO_TRI' } });
        expect(tx.bao_tri.create).toHaveBeenCalledWith({
            data: expect.objectContaining({ maXe: 1, noiDung: 'Thay nhot', chiPhi: 300000, trangThai: 'DANG_BAO_TRI' }),
        });
        expect(ketQua.trangThai).toBe('DANG_BAO_TRI');
    });

    // Mục tiêu: kiểm tra "UT42 - Khong tao them phieu khi xe da dang bao tri" | Mong đợi: báo lỗi: Xe đang trong quá trình bảo trì và không ghi dữ liệu.
    test('UT42 - Khong tao them phieu khi xe da dang bao tri', async () => {
        tx.xe.findUnique.mockResolvedValue({ maXe: 1, trangThai: 'DANG_BAO_TRI' });
        await expect(startMaintenance(1, 'x')).rejects.toThrow('Xe đang trong quá trình bảo trì');
        expect(tx.bao_tri.create).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "UT43 - Khong bao tri khi xe co hop dong sap toi" | Mong đợi: báo lỗi: Xe đã có hợp đồng sắp tới và không ghi dữ liệu.
    test('UT43 - Khong bao tri khi xe co hop dong sap toi', async () => {
        tx.hop_dong.findFirst.mockResolvedValue({ maHD: 8 });
        await expect(startMaintenance(1, 'x')).rejects.toThrow('Xe đã có hợp đồng sắp tới');
        expect(tx.xe.update).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "UT44 - Khong bao tri xe da ngung hoat dong / chi phi am" | Mong đợi: báo lỗi: Xe đã ngừng hoạt động.
    test('UT44 - Khong bao tri xe da ngung hoat dong / chi phi am', async () => {
        tx.xe.findUnique.mockResolvedValue({ maXe: 1, trangThai: 'NGUNG_HOAT_DONG' });
        await expect(startMaintenance(1, 'x')).rejects.toThrow('Xe đã ngừng hoạt động');
        await expect(startMaintenance(1, 'x', -1)).rejects.toThrow('Chi phí bảo trì không hợp lệ');
    });

    // Mục tiêu: kiểm tra "UT82 - Tu choi chi phi hoan tat bao tri am hoac khong huu han" | Mong đợi: báo lỗi: Chi phí bảo trì không hợp lệ và không ghi dữ liệu.
    test('UT82 - Tu choi chi phi hoan tat bao tri am hoac khong huu han', async () => {
        for (const chiPhi of [-1, NaN, Infinity]) {
            await expect(completeMaintenance(1, chiPhi)).rejects.toThrow('Chi phí bảo trì không hợp lệ');
        }
        expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "UT23 - Tu choi hoan thanh phieu bao tri da xong truoc do" | Mong đợi: báo lỗi: Phiếu này đã hoàn thành và không ghi dữ liệu.
    test('UT23 - Tu choi hoan thanh phieu bao tri da xong truoc do', async () => {
        tx.bao_tri.findUnique.mockResolvedValue({ maBT: 1, maXe: 1, trangThai: 'DA_HOAN_THANH' });
        await expect(completeMaintenance(1)).rejects.toThrow('Phiếu này đã hoàn thành');
        expect(tx.xe.update).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "UT24 - Hoan thanh bao tri thanh cong chuyen xe ve SAN_SANG" | Mong đợi: gọi Prisma với đúng dữ liệu.
    test('UT24 - Hoan thanh bao tri thanh cong chuyen xe ve SAN_SANG', async () => {
        tx.bao_tri.findUnique
            .mockResolvedValueOnce({ maBT: 1, maXe: 1, trangThai: 'DANG_BAO_TRI' }) // Mỗi lần gọi lấy kết quả kế tiếp trong kịch bản.
            .mockResolvedValueOnce({ maBT: 1, maXe: 1, trangThai: 'DA_HOAN_THANH' }); // Mỗi lần gọi lấy kết quả kế tiếp trong kịch bản.
        tx.xe.findUnique.mockResolvedValue({ maXe: 1, trangThai: 'DANG_BAO_TRI' });
        const ketQua = await completeMaintenance(1, 450000);
        expect(tx.bao_tri.updateMany).toHaveBeenCalledWith({
            where: { maBT: 1, trangThai: { not: 'DA_HOAN_THANH' } },
            data: expect.objectContaining({ trangThai: 'DA_HOAN_THANH', chiPhi: 450000 }),
        });
        expect(tx.xe.update).toHaveBeenCalledWith({ where: { maXe: 1 }, data: { trangThai: 'SAN_SANG' } });
        expect(ketQua.trangThai).toBe('DA_HOAN_THANH');
    });

    // Mục tiêu: kiểm tra "UT83 - Bao loi neu khong tim thay phieu bao tri" | Mong đợi: báo lỗi: Không tìm thấy phiếu bảo trì và không ghi dữ liệu.
    test('UT83 - Bao loi neu khong tim thay phieu bao tri', async () => {
        tx.bao_tri.findUnique.mockResolvedValue(null);
        await expect(completeMaintenance(999)).rejects.toThrow('Không tìm thấy phiếu bảo trì');
        expect(tx.bao_tri.updateMany).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "UT84 - Khong cap nhat xe neu phieu bao tri vua bi hoan thanh" | Mong đợi: báo lỗi: Phiếu này đã hoàn thành và không ghi dữ liệu.
    test('UT84 - Khong cap nhat xe neu phieu bao tri vua bi hoan thanh', async () => {
        tx.bao_tri.findUnique.mockResolvedValue({ maBT: 1, maXe: 1, trangThai: 'DANG_BAO_TRI' });
        tx.bao_tri.updateMany.mockResolvedValue({ count: 0 }); // count = 0 nghĩa là trạng thái đã bị đổi trước đó.
        await expect(completeMaintenance(1)).rejects.toThrow('Phiếu này đã hoàn thành');
        expect(tx.bao_tri.count).not.toHaveBeenCalled();
        expect(tx.xe.update).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "UT45 - Con phieu bao tri khac dang mo thi chua tra xe ve SAN_SANG" | Mong đợi: kết quả đúng theo tình huống.
    test('UT45 - Con phieu bao tri khac dang mo thi chua tra xe ve SAN_SANG', async () => {
        tx.bao_tri.findUnique.mockResolvedValue({ maBT: 1, maXe: 1, trangThai: 'DANG_BAO_TRI' });
        tx.bao_tri.count.mockResolvedValue(1);
        await completeMaintenance(1);
        expect(tx.xe.update).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "UT46 - Xe khong o trang thai DANG_BAO_TRI (vd ngung hoat dong) thi giu nguyen" | Mong đợi: kết quả đúng theo tình huống.
    test('UT46 - Xe khong o trang thai DANG_BAO_TRI (vd ngung hoat dong) thi giu nguyen', async () => {
        tx.bao_tri.findUnique.mockResolvedValue({ maBT: 1, maXe: 1, trangThai: 'DANG_BAO_TRI' });
        tx.xe.findUnique.mockResolvedValue({ maXe: 1, trangThai: 'NGUNG_HOAT_DONG' });
        await completeMaintenance(1);
        expect(tx.xe.update).not.toHaveBeenCalled();
    });
});

// =====================================================
// 2. TIM KIEM VA THONG KE
// =====================================================
// Nhóm này kiểm tra: Unit Test - Tim kiem va Thong ke.
describe('Unit Test - Tim kiem va Thong ke', () => {
    // Mục tiêu: kiểm tra "UT25 - Tim xe kha dung loai bo cac xe da co lich ban" | Mong đợi: gọi Prisma với đúng dữ liệu.
    test('UT25 - Tim xe kha dung loai bo cac xe da co lich ban', async () => {
        prisma.hop_dong.findMany.mockResolvedValue([{ maXe: 2 }, { maXe: 3 }]);
        prisma.xe.findMany.mockResolvedValue([{ maXe: 1 }]);
        const ketQua = await findAvailableVehicles('2026-11-10', '2026-11-12');
        expect(prisma.xe.findMany).toHaveBeenCalledWith(
            expect.objectContaining({
                where: { trangThai: { in: ['SAN_SANG', 'DANG_THUE'] }, maXe: { notIn: [2, 3] } },
            })
        );
        expect(ketQua).toHaveLength(1);
    });

    // Mục tiêu: kiểm tra "UT47 - Loc xe kha dung theo loai xe" | Mong đợi: gọi Prisma với đúng dữ liệu.
    test('UT47 - Loc xe kha dung theo loai xe', async () => {
        prisma.hop_dong.findMany.mockResolvedValue([]);
        prisma.xe.findMany.mockResolvedValue([]);
        await findAvailableVehicles('2026-11-10', '2026-11-12', 4);
        expect(prisma.xe.findMany).toHaveBeenCalledWith(
            expect.objectContaining({ where: expect.objectContaining({ maLoaiXe: 4 }) })
        );
    });

    // Mục tiêu: kiểm tra "UT48 - Tim xe voi khoang ngay khong hop le" | Mong đợi: báo lỗi: Ngày trả phải sau ngày thuê.
    test('UT48 - Tim xe voi khoang ngay khong hop le', async () => {
        await expect(findAvailableVehicles('2026-11-12', '2026-11-10')).rejects.toThrow('Ngày trả phải sau ngày thuê');
        await expect(findAvailableVehicles('abc', '2026-11-10')).rejects.toThrow('Ngày thuê không hợp lệ');
    });

    // Mục tiêu: kiểm tra "UT26 - Thong ke so luong xe theo tung trang thai" | Mong đợi: trả về kết quả đúng.
    test('UT26 - Thong ke so luong xe theo tung trang thai', async () => {
        jest.useFakeTimers({ now: new Date('2026-11-17T12:00:00Z') });
        prisma.xe.groupBy.mockResolvedValue([
            { trangThai: 'SAN_SANG', _count: { _all: 5 } },
            { trangThai: 'DANG_THUE', _count: { _all: 2 } },
        ]);
        expect(await countVehiclesByStatus()).toEqual([
            { trangThai: 'SAN_SANG', soLuong: 5 },
            { trangThai: 'DANG_THUE', soLuong: 2 },
        ]);
    });

    // Mục tiêu: kiểm tra "UT49 - Thong ke chi phi bao tri theo xe" | Mong đợi: trả về kết quả đúng.
    test('UT49 - Thong ke chi phi bao tri theo xe', async () => {
        prisma.bao_tri.groupBy.mockResolvedValue([
            { maXe: 1, _count: { _all: 2 }, _sum: { chiPhi: 900000 } },
            { maXe: 2, _count: { _all: 1 }, _sum: { chiPhi: null } },
        ]);
        expect(await getMaintenanceCostByVehicle()).toEqual([
            { maXe: 1, soLanBaoTri: 2, tongChiPhi: 900000 },
            { maXe: 2, soLanBaoTri: 1, tongChiPhi: 0 },
        ]);
    });

    // Mục tiêu: kiểm tra "UT50 - Xe duoc thue nhieu nhat (bo qua hop dong da huy)" | Mong đợi: gọi Prisma với đúng dữ liệu.
    test('UT50 - Xe duoc thue nhieu nhat (bo qua hop dong da huy)', async () => {
        prisma.hop_dong.groupBy.mockResolvedValue([{ maXe: 3, _count: { _all: 4 } }]);
        expect(await getMostRentedVehicles(3)).toEqual([{ maXe: 3, soLanThue: 4 }]);
        expect(prisma.hop_dong.groupBy).toHaveBeenCalledWith(
            expect.objectContaining({ where: { trangThai: { not: 'DA_HUY' } }, take: 3 })
        );
    });

    // Mục tiêu: kiểm tra "UT90 - getMostRentedVehicles mac dinh gioi han 5 xe" | Mong đợi: gọi Prisma với đúng dữ liệu.
    test('UT90 - getMostRentedVehicles mac dinh gioi han 5 xe', async () => {
        prisma.hop_dong.groupBy.mockResolvedValue([]);
        expect(await getMostRentedVehicles()).toEqual([]);
        expect(prisma.hop_dong.groupBy).toHaveBeenCalledWith(
            expect.objectContaining({ take: 5 })
        );
    });

    // Mục tiêu: kiểm tra "UT95 - getMostRentedVehicles không truyền tham số thì yêu cầu 5 xe" | Mong đợi: gọi Prisma với đúng dữ liệu.
    test('UT95 - getMostRentedVehicles không truyền tham số thì yêu cầu 5 xe', async () => {
        prisma.hop_dong.groupBy.mockResolvedValue([]);
        await getMostRentedVehicles();
        expect(prisma.hop_dong.groupBy).toHaveBeenCalledWith(
            expect.objectContaining({ take: 5 })
        );
    });
});

// =====================================================
// 3. THOI GIAN DEM 4 GIO GIUA HAI HOP DONG
// =====================================================
// Nhóm này kiểm tra: Unit Test - Thoi gian dem 4 gio.
describe('Unit Test - Thoi gian dem 4 gio', () => {
    // Mục tiêu: kiểm tra "UT65 - findAvailableVehicles cung ap dung dem 4h" | Mong đợi: trả về kết quả đúng.
    test('UT65 - findAvailableVehicles cung ap dung dem 4h', async () => {
        jest.useFakeTimers({ now: new Date('2026-11-17T12:00:00Z') });
        prisma.hop_dong.findMany.mockResolvedValue([]);
        prisma.xe.findMany.mockResolvedValue([]);
        await findAvailableVehicles('2026-11-21T08:00:00Z', '2026-11-23T08:00:00Z');
        const where = prisma.hop_dong.findMany.mock.calls[0][0].where;
        expect(where.ngayThue.lt).toEqual(new Date('2026-11-23T12:00:00Z'));
        expect(where.ngayTra.gt).toEqual(new Date('2026-11-21T04:00:00Z'));
    });
});
