import { jest, describe, test, expect, beforeEach } from '@jest/globals';

// Unit test cho services/tim-kiem-xe.js (Nguyễn Thị Cẩm Tiên) bằng Jest.
// src/db.js được thay bằng mock nên không cần MySQL; test tích hợp thật nằm ở integration/tim-kiem-xe.integration.js.
const db = { query: jest.fn(), execute: jest.fn(), transaction: jest.fn() };
jest.unstable_mockModule('../db.js', () => db);

const { searchVehicles } = await import('../services/tim-kiem-xe.js');

beforeEach(() => {
    jest.resetAllMocks();
    db.query.mockResolvedValue([]);
});

describe('Unit Test - Tim kiem xe', () => {
    // Mục tiêu: kiểm tra "TKX01 - Khong dieu kien thi khong co WHERE" | Mong đợi: lấy toàn bộ xe, sắp xếp theo maXe.
    test('TKX01 - Khong dieu kien thi khong co WHERE', async () => {
        await searchVehicles();
        const [sql, params] = db.query.mock.calls[0];
        expect(sql).not.toMatch(/WHERE/);
        expect(sql).toMatch(/ORDER BY x\.maXe/);
        expect(params).toEqual([]);
    });

    // Mục tiêu: kiểm tra "TKX02 - Tu khoa tim theo bien so hoac mau xe" | Mong đợi: LIKE trên cả hai cột, tham số có %.
    test('TKX02 - Tu khoa tim theo bien so hoac mau xe', async () => {
        await searchVehicles({ keyword: ' 43A ' });
        const [sql, params] = db.query.mock.calls[0];
        expect(sql).toMatch(/\(x\.bienSoXe LIKE \? OR x\.mauXe LIKE \?\)/);
        expect(params).toEqual(['%43A%', '%43A%']);
    });

    // Mục tiêu: kiểm tra "TKX03 - Ky tu dac biet trong tu khoa duoc escape" | Mong đợi: % và _ không thành ký tự đại diện.
    test('TKX03 - Ky tu dac biet trong tu khoa duoc escape', async () => {
        await searchVehicles({ keyword: '5%_' });
        expect(db.query.mock.calls[0][1]).toEqual(['%5\\%\\_%', '%5\\%\\_%']);
    });

    // Mục tiêu: kiểm tra "TKX04 - Ket hop loai xe va trang thai" | Mong đợi: hai điều kiện nối bằng AND, tham số theo thứ tự.
    test('TKX04 - Ket hop loai xe va trang thai', async () => {
        await searchVehicles({ maLoaiXe: 2, trangThai: 'SAN_SANG' });
        const [sql, params] = db.query.mock.calls[0];
        expect(sql).toMatch(/WHERE x\.maLoaiXe = \? AND x\.trangThai = \?/);
        expect(params).toEqual([2, 'SAN_SANG']);
    });

    // Mục tiêu: kiểm tra "TKX05 - Tu khoa rong duoc bo qua" | Mong đợi: không thêm điều kiện LIKE.
    test('TKX05 - Tu khoa rong duoc bo qua', async () => {
        await searchVehicles({ keyword: '   ' });
        expect(db.query.mock.calls[0][0]).not.toMatch(/LIKE/);
    });

    // Mục tiêu: kiểm tra "TKX06 - Trang thai hoac ma loai xe khong hop le" | Mong đợi: báo lỗi, không truy vấn DB.
    test('TKX06 - Trang thai hoac ma loai xe khong hop le', async () => {
        await expect(searchVehicles({ trangThai: 'ABC' })).rejects.toThrow('Trạng thái xe không hợp lệ');
        await expect(searchVehicles({ maLoaiXe: 'x' })).rejects.toThrow('Mã loại xe không hợp lệ');
        await expect(searchVehicles({ maLoaiXe: 0 })).rejects.toThrow('Mã loại xe không hợp lệ');
        expect(db.query).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "TKX07 - Tra ve ket qua cua truy van" | Mong đợi: trả đúng danh sách DB trả về.
    test('TKX07 - Tra ve ket qua cua truy van', async () => {
        const rows = [{ maXe: 1, bienSoXe: '43A-12345' }];
        db.query.mockResolvedValue(rows);
        expect(await searchVehicles({ keyword: '43A' })).toBe(rows);
    });
});
