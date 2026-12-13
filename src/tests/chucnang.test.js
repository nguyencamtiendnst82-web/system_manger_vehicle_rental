import { jest, describe, test, expect, beforeEach, afterEach } from '@jest/globals';

// File này kiểm tra nghiệp vụ Quản lý (xe, bảo trì, thống kê xe) bằng Jest; src/db.js được thay bằng mock nên không cần MySQL.
// =====================================================
// GIA LAP MYSQL2 / DB.JS (MOCK OBJECTS)
// Khong ket noi den co so du lieu MySQL that
// =====================================================

const db = {
    query: jest.fn(),
    execute: jest.fn(),
    transaction: jest.fn(),
};

// Gia lap doi tuong transaction tx (chung 1 connection)
const tx = {
    query: jest.fn(),
    execute: jest.fn(),
};

// Mock module db.js truoc khi import chucnang.js
jest.unstable_mockModule('../db.js', () => db);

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
    db.transaction.mockImplementation(async (callback) => callback(tx));
    tx.execute.mockResolvedValue({ insertId: 5, affectedRows: 1 });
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
        tx.query
            .mockResolvedValueOnce([]) // FOR UPDATE
            .mockResolvedValueOnce([{ maXe: 1, trangThai: 'DANG_THUE' }]);
        await expect(startMaintenance(1, 'Thay nhot')).rejects.toThrow('Xe đang được thuê, không thể bảo trì lúc này');
        expect(tx.execute).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "UT22 - Bat dau bao tri thanh cong chuyen xe sang DANG_BAO_TRI" | Mong đợi: gọi SQL với đúng dữ liệu.
    test('UT22 - Bat dau bao tri thanh cong chuyen xe sang DANG_BAO_TRI', async () => {
        tx.query
            .mockResolvedValueOnce([]) // FOR UPDATE
            .mockResolvedValueOnce([{ maXe: 1, trangThai: 'SAN_SANG', soKmDaChay: 1000 }]) // getVehicleOrThrow
            .mockResolvedValueOnce([]) // hop_dong sap toi
            .mockResolvedValueOnce([{ maBT: 5, maXe: 1, noiDung: 'Thay nhot', chiPhi: 300000, trangThai: 'DANG_BAO_TRI' }]); // getMaintenanceOrThrow
        const ketQua = await startMaintenance(1, 'Thay nhot', 300000);
        expect(tx.execute).toHaveBeenCalledWith(
            "UPDATE xe SET trangThai = 'DANG_BAO_TRI' WHERE maXe = ?",
            [1]
        );
        expect(tx.execute).toHaveBeenCalledWith(
            expect.stringContaining('INSERT INTO bao_tri'),
            [1, 'Thay nhot', 300000, expect.any(Date)]
        );
        expect(ketQua.trangThai).toBe('DANG_BAO_TRI');
    });

    // Mục tiêu: kiểm tra "UT42 - Khong tao them phieu khi xe da dang bao tri" | Mong đợi: báo lỗi: Xe đang trong quá trình bảo trì và không ghi dữ liệu.
    test('UT42 - Khong tao them phieu khi xe da dang bao tri', async () => {
        tx.query
            .mockResolvedValueOnce([]) // FOR UPDATE
            .mockResolvedValueOnce([{ maXe: 1, trangThai: 'DANG_BAO_TRI' }]);
        await expect(startMaintenance(1, 'x')).rejects.toThrow('Xe đang trong quá trình bảo trì');
        expect(tx.execute).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "UT43 - Khong bao tri khi xe co hop dong sap toi" | Mong đợi: báo lỗi: Xe đã có hợp đồng sắp tới và không ghi dữ liệu.
    test('UT43 - Khong bao tri khi xe co hop dong sap toi', async () => {
        tx.query
            .mockResolvedValueOnce([]) // FOR UPDATE
            .mockResolvedValueOnce([{ maXe: 1, trangThai: 'SAN_SANG' }])
            .mockResolvedValueOnce([{ maHD: 8 }]);
        await expect(startMaintenance(1, 'x')).rejects.toThrow('Xe đã có hợp đồng sắp tới');
        expect(tx.execute).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "UT44 - Khong bao tri xe da ngung hoat dong / chi phi am" | Mong đợi: báo lỗi: Xe đã ngừng hoạt động.
    test('UT44 - Khong bao tri xe da ngung hoat dong / chi phi am', async () => {
        tx.query
            .mockResolvedValueOnce([]) // FOR UPDATE
            .mockResolvedValueOnce([{ maXe: 1, trangThai: 'NGUNG_HOAT_DONG' }]);
        await expect(startMaintenance(1, 'x')).rejects.toThrow('Xe đã ngừng hoạt động');
        await expect(startMaintenance(1, 'x', -1)).rejects.toThrow('Chi phí bảo trì không hợp lệ');
    });

    // Mục tiêu: kiểm tra "UT82 - Tu choi chi phi hoan tat bao tri am hoac khong huu han" | Mong đợi: báo lỗi: Chi phí bảo trì không hợp lệ và không ghi dữ liệu.
    test('UT82 - Tu choi chi phi hoan tat bao tri am hoac khong huu han', async () => {
        for (const chiPhi of [-1, NaN, Infinity]) {
            await expect(completeMaintenance(1, chiPhi)).rejects.toThrow('Chi phí bảo trì không hợp lệ');
        }
        expect(db.transaction).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "UT23 - Tu choi hoan thanh phieu bao tri da xong truoc do" | Mong đợi: báo lỗi: Phiếu này đã hoàn thành và không ghi dữ liệu.
    test('UT23 - Tu choi hoan thanh phieu bao tri da xong truoc do', async () => {
        tx.query.mockResolvedValueOnce([{ maBT: 1, maXe: 1, trangThai: 'DA_HOAN_THANH' }]);
        await expect(completeMaintenance(1)).rejects.toThrow('Phiếu này đã hoàn thành');
        expect(tx.execute).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "UT24 - Hoan thanh bao tri thanh cong chuyen xe ve SAN_SANG" | Mong đợi: gọi SQL với đúng dữ liệu.
    test('UT24 - Hoan thanh bao tri thanh cong chuyen xe ve SAN_SANG', async () => {
        tx.query
            .mockResolvedValueOnce([{ maBT: 1, maXe: 1, trangThai: 'DANG_BAO_TRI' }]) // getMaintenanceOrThrow (truoc)
            .mockResolvedValueOnce([]) // FOR UPDATE
            .mockResolvedValueOnce([{ n: 0 }]) // stillOpen count
            .mockResolvedValueOnce([{ maXe: 1, trangThai: 'DANG_BAO_TRI' }]) // getVehicleOrThrow
            .mockResolvedValueOnce([{ maBT: 1, maXe: 1, trangThai: 'DA_HOAN_THANH', chiPhi: 450000 }]); // getMaintenanceOrThrow (sau)
        const ketQua = await completeMaintenance(1, 450000);
        expect(tx.execute).toHaveBeenCalledWith(
            expect.stringMatching(/UPDATE bao_tri[\s\S]*trangThai = 'DA_HOAN_THANH'[\s\S]*WHERE maBT = \? AND trangThai <> 'DA_HOAN_THANH'/),
            [expect.any(Date), 450000, 1]
        );
        expect(tx.execute).toHaveBeenCalledWith(
            "UPDATE xe SET trangThai = 'SAN_SANG' WHERE maXe = ?",
            [1]
        );
        expect(ketQua.trangThai).toBe('DA_HOAN_THANH');
    });

    // Mục tiêu: kiểm tra "UT83 - Bao loi neu khong tim thay phieu bao tri" | Mong đợi: báo lỗi: Không tìm thấy phiếu bảo trì và không ghi dữ liệu.
    test('UT83 - Bao loi neu khong tim thay phieu bao tri', async () => {
        tx.query.mockResolvedValueOnce([]);
        await expect(completeMaintenance(999)).rejects.toThrow('Không tìm thấy phiếu bảo trì');
        expect(tx.execute).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "UT84 - Khong cap nhat xe neu phieu bao tri vua bi hoan thanh" | Mong đợi: báo lỗi: Phiếu này đã hoàn thành và không ghi dữ liệu.
    test('UT84 - Khong cap nhat xe neu phieu bao tri vua bi hoan thanh', async () => {
        tx.query
            .mockResolvedValueOnce([{ maBT: 1, maXe: 1, trangThai: 'DANG_BAO_TRI' }])
            .mockResolvedValueOnce([]); // FOR UPDATE
        tx.execute.mockResolvedValueOnce({ affectedRows: 0 }); // affectedRows = 0 nghĩa là trạng thái đã bị đổi trước đó.
        await expect(completeMaintenance(1)).rejects.toThrow('Phiếu này đã hoàn thành');
        expect(tx.execute).toHaveBeenCalledTimes(1);
    });

    // Mục tiêu: kiểm tra "UT45 - Con phieu bao tri khac dang mo thi chua tra xe ve SAN_SANG" | Mong đợi: kết quả đúng theo tình huống.
    test('UT45 - Con phieu bao tri khac dang mo thi chua tra xe ve SAN_SANG', async () => {
        tx.query
            .mockResolvedValueOnce([{ maBT: 1, maXe: 1, trangThai: 'DANG_BAO_TRI' }])
            .mockResolvedValueOnce([]) // FOR UPDATE
            .mockResolvedValueOnce([{ n: 1 }]) // con 1 phieu mo
            .mockResolvedValueOnce([{ maBT: 1, maXe: 1, trangThai: 'DA_HOAN_THANH' }]);
        await completeMaintenance(1);
        expect(tx.execute).not.toHaveBeenCalledWith(
            "UPDATE xe SET trangThai = 'SAN_SANG' WHERE maXe = ?",
            expect.anything()
        );
    });

    // Mục tiêu: kiểm tra "UT46 - Xe khong o trang thai DANG_BAO_TRI (vd ngung hoat dong) thi giu nguyen" | Mong đợi: kết quả đúng theo tình huống.
    test('UT46 - Xe khong o trang thai DANG_BAO_TRI (vd ngung hoat dong) thi giu nguyen', async () => {
        tx.query
            .mockResolvedValueOnce([{ maBT: 1, maXe: 1, trangThai: 'DANG_BAO_TRI' }])
            .mockResolvedValueOnce([]) // FOR UPDATE
            .mockResolvedValueOnce([{ n: 0 }])
            .mockResolvedValueOnce([{ maXe: 1, trangThai: 'NGUNG_HOAT_DONG' }])
            .mockResolvedValueOnce([{ maBT: 1, maXe: 1, trangThai: 'DA_HOAN_THANH' }]);
        await completeMaintenance(1);
        expect(tx.execute).not.toHaveBeenCalledWith(
            "UPDATE xe SET trangThai = 'SAN_SANG' WHERE maXe = ?",
            expect.anything()
        );
    });
});

// =====================================================
// 2. TIM KIEM VA THONG KE
// =====================================================
// Nhóm này kiểm tra: Unit Test - Tim kiem va Thong ke.
describe('Unit Test - Tim kiem va Thong ke', () => {
    // Mục tiêu: kiểm tra "UT25 - Tim xe kha dung loai bo cac xe da co lich ban" | Mong đợi: gọi SQL với đúng dữ liệu.
    test('UT25 - Tim xe kha dung loai bo cac xe da co lich ban', async () => {
        db.query
            .mockResolvedValueOnce([{ maXe: 2 }, { maXe: 3 }])
            .mockResolvedValueOnce([{ maXe: 1, maLoaiXe: 1, tenLoaiXe: 'Xe 4 cho', hangXe: 'Toyota' }]);
        const ketQua = await findAvailableVehicles('2026-11-10', '2026-11-12');
        expect(db.query).toHaveBeenLastCalledWith(
            expect.stringMatching(/x\.trangThai IN \('SAN_SANG', 'DANG_THUE'\) AND x\.maXe NOT IN \(\?, \?\)/),
            [2, 3]
        );
        expect(ketQua).toHaveLength(1);
    });

    // Mục tiêu: kiểm tra "UT47 - Loc xe kha dung theo loai xe" | Mong đợi: gọi SQL với đúng dữ liệu.
    test('UT47 - Loc xe kha dung theo loai xe', async () => {
        db.query
            .mockResolvedValueOnce([])
            .mockResolvedValueOnce([]);
        await findAvailableVehicles('2026-11-10', '2026-11-12', 4);
        expect(db.query).toHaveBeenLastCalledWith(
            expect.stringContaining('x.maLoaiXe = ?'),
            [4]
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
        db.query.mockResolvedValue([
            { trangThai: 'SAN_SANG', soLuong: 5 },
            { trangThai: 'DANG_THUE', soLuong: 2 },
        ]);
        expect(await countVehiclesByStatus()).toEqual([
            { trangThai: 'SAN_SANG', soLuong: 5 },
            { trangThai: 'DANG_THUE', soLuong: 2 },
        ]);
    });

    // Mục tiêu: kiểm tra "UT49 - Thong ke chi phi bao tri theo xe" | Mong đợi: trả về kết quả đúng.
    test('UT49 - Thong ke chi phi bao tri theo xe', async () => {
        db.query.mockResolvedValue([
            { maXe: 1, soLanBaoTri: 2, tongChiPhi: 900000 },
            { maXe: 2, soLanBaoTri: 1, tongChiPhi: 0 },
        ]);
        expect(await getMaintenanceCostByVehicle()).toEqual([
            { maXe: 1, soLanBaoTri: 2, tongChiPhi: 900000 },
            { maXe: 2, soLanBaoTri: 1, tongChiPhi: 0 },
        ]);
    });

    // Mục tiêu: kiểm tra "UT50 - Xe duoc thue nhieu nhat (bo qua hop dong da huy)" | Mong đợi: gọi SQL với đúng dữ liệu.
    test('UT50 - Xe duoc thue nhieu nhat (bo qua hop dong da huy)', async () => {
        db.query.mockResolvedValue([{ maXe: 3, soLanThue: 4 }]);
        expect(await getMostRentedVehicles(3)).toEqual([{ maXe: 3, soLanThue: 4 }]);
        expect(db.query).toHaveBeenCalledWith(
            expect.stringMatching(/WHERE trangThai <> 'DA_HUY'[\s\S]*LIMIT \?/),
            [3]
        );
    });

    // Mục tiêu: kiểm tra "UT90 - getMostRentedVehicles mac dinh gioi han 5 xe" | Mong đợi: gọi SQL với đúng dữ liệu.
    test('UT90 - getMostRentedVehicles mac dinh gioi han 5 xe', async () => {
        db.query.mockResolvedValue([]);
        expect(await getMostRentedVehicles()).toEqual([]);
        expect(db.query).toHaveBeenCalledWith(
            expect.stringContaining('LIMIT ?'),
            [5]
        );
    });

    // Mục tiêu: kiểm tra "UT95 - getMostRentedVehicles không truyền tham số thì yêu cầu 5 xe" | Mong đợi: gọi SQL với đúng dữ liệu.
    test('UT95 - getMostRentedVehicles không truyền tham số thì yêu cầu 5 xe', async () => {
        db.query.mockResolvedValue([]);
        await getMostRentedVehicles();
        expect(db.query).toHaveBeenCalledWith(
            expect.stringContaining('LIMIT ?'),
            [5]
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
        db.query
            .mockResolvedValueOnce([])
            .mockResolvedValueOnce([]);
        await findAvailableVehicles('2026-11-21T08:00:00Z', '2026-11-23T08:00:00Z');
        const params = db.query.mock.calls[0][1];
        expect(params[3]).toEqual(new Date('2026-11-23T12:00:00Z'));
        expect(params[4]).toEqual(new Date('2026-11-21T04:00:00Z'));
    });
});
