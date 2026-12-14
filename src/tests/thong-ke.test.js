import { jest, describe, test, expect, beforeEach } from '@jest/globals';

// Unit test cho services/thong-ke.js (Phạm Thị Phương Linh) bằng Jest.
// src/db.js được thay bằng mock nên không cần MySQL; test tích hợp thật nằm ở integration/thong-ke.integration.js.
const db = { query: jest.fn(), execute: jest.fn(), transaction: jest.fn() };
jest.unstable_mockModule('../db.js', () => db);

const {
    countVehiclesByStatus,
    getMaintenanceCostByVehicle,
    getMaintenanceCostByMonth,
    getMostRentedVehicles,
} = await import('../services/thong-ke.js');

beforeEach(() => {
    jest.resetAllMocks();
});

describe('Unit Test - Thong ke', () => {
    // Mục tiêu: kiểm tra "UT26 - Thong ke so luong xe luon du 4 trang thai" | Mong đợi: trạng thái không có xe trả về 0.
    test('UT26 - Thong ke so luong xe luon du 4 trang thai', async () => {
        db.query.mockResolvedValue([
            { trangThai: 'SAN_SANG', soLuong: 5 },
            { trangThai: 'DANG_THUE', soLuong: 2 },
        ]);
        expect(await countVehiclesByStatus()).toEqual([
            { trangThai: 'SAN_SANG', soLuong: 5 },
            { trangThai: 'DANG_THUE', soLuong: 2 },
            { trangThai: 'DANG_BAO_TRI', soLuong: 0 },
            { trangThai: 'NGUNG_HOAT_DONG', soLuong: 0 },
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

    // Mục tiêu: kiểm tra "UT123 - Thong ke chi phi bao tri theo thang trong nam" | Mong đợi: gọi SQL với đúng năm và trả về số.
    test('UT123 - Thong ke chi phi bao tri theo thang trong nam', async () => {
        db.query.mockResolvedValue([
            { thang: 1, soLan: 2, tongChiPhi: '900000' },
            { thang: 3, soLan: 1, tongChiPhi: 350000 },
        ]);
        expect(await getMaintenanceCostByMonth(2026)).toEqual([
            { thang: 1, soLanBaoTri: 2, tongChiPhi: 900000 },
            { thang: 3, soLanBaoTri: 1, tongChiPhi: 350000 },
        ]);
        expect(db.query).toHaveBeenCalledWith(expect.stringContaining('YEAR(ngayBatDau) = ?'), [2026]);
    });

    // Mục tiêu: kiểm tra "UT124 - Thong ke theo thang voi nam khong hop le" | Mong đợi: báo lỗi: Năm không hợp lệ và không truy vấn DB.
    test('UT124 - Thong ke theo thang voi nam khong hop le', async () => {
        for (const nam of ['abc', 1899, 10000, 2026.5, undefined]) {
            await expect(getMaintenanceCostByMonth(nam)).rejects.toThrow('Năm không hợp lệ');
        }
        expect(db.query).not.toHaveBeenCalled();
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
});
