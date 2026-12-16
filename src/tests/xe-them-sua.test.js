import { jest, describe, test, expect, beforeEach } from '@jest/globals';

// File này kiểm tra nhap xe va sua xe bằng Jest; src/db.js được thay bằng mock nên không cần MySQL.
const db = { query: jest.fn(), execute: jest.fn(), transaction: jest.fn() };
const tx = { query: jest.fn(), execute: jest.fn() };
jest.unstable_mockModule('../db.js', () => db);

const { addVehicle, updateVehicle } = await import('../services/xe-them-sua.js');

beforeEach(() => {
    jest.resetAllMocks();
    db.transaction.mockImplementation(async (callback) => callback(tx));
    tx.execute.mockResolvedValue({ insertId: 5, affectedRows: 1 });
});

describe('Unit Test - nhap xe va sua xe', () => {
    // Mục tiêu: kiểm tra "UT111 - Nhap xe voi bien so rong, so cho <= 0 hoac km am" | Mong đợi: báo lỗi và không truy vấn DB.
    test('UT111 - Nhap xe voi bien so rong, so cho <= 0 hoac km am', async () => {
        await expect(addVehicle({ maLoaiXe: 1, bienSoXe: '   ', soCho: 4 })).rejects.toThrow('Biển số xe không được để trống');
        await expect(addVehicle({ maLoaiXe: 1, bienSoXe: 'A-1', soCho: 0 })).rejects.toThrow('Số chỗ phải là số nguyên dương');
        await expect(addVehicle({ maLoaiXe: 1, bienSoXe: 'A-1', soCho: 4, soKmDaChay: -1 })).rejects.toThrow('Số km đã chạy không hợp lệ');
        expect(db.query).not.toHaveBeenCalled();
        expect(db.execute).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "UT112 - Nhap xe voi loai xe khong ton tai" | Mong đợi: báo lỗi: Loại xe không tồn tại và không INSERT.
    test('UT112 - Nhap xe voi loai xe khong ton tai', async () => {
        db.query.mockResolvedValueOnce([]);
        await expect(addVehicle({ maLoaiXe: 99, bienSoXe: 'A-1', soCho: 4 })).rejects.toThrow('Loại xe không tồn tại');
        expect(db.execute).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "UT113 - Nhap xe trung bien so (loi UNIQUE cua DB)" | Mong đợi: báo lỗi: Biển số xe đã tồn tại.
    test('UT113 - Nhap xe trung bien so (loi UNIQUE cua DB)', async () => {
        db.query.mockResolvedValueOnce([{ maLoaiXe: 1 }]);
        db.execute.mockRejectedValueOnce(Object.assign(new Error('Duplicate entry'), { code: 'ER_DUP_ENTRY' }));
        await expect(addVehicle({ maLoaiXe: 1, bienSoXe: 'a-1', soCho: 4 })).rejects.toThrow('Biển số xe đã tồn tại');
    });

    // Mục tiêu: kiểm tra "UT114 - Nhap xe hop le: bien so duoc chuan hoa, trang thai SAN_SANG" | Mong đợi: gọi INSERT với đúng dữ liệu.
    test('UT114 - Nhap xe hop le: bien so duoc chuan hoa, trang thai SAN_SANG', async () => {
        db.query
            .mockResolvedValueOnce([{ maLoaiXe: 1 }]) // loai xe ton tai
            .mockResolvedValueOnce([{ maXe: 9, bienSoXe: 'TST-1', trangThai: 'SAN_SANG' }]); // getVehicleOrThrow
        db.execute.mockResolvedValueOnce({ insertId: 9 });
        const ketQua = await addVehicle({ maLoaiXe: 1, bienSoXe: ' tst-1 ', mauXe: 'Do', soCho: 4 });
        expect(db.execute).toHaveBeenCalledWith(
            expect.stringMatching(/INSERT INTO xe[\s\S]*'SAN_SANG'/),
            [1, 'TST-1', 'Do', 0, 4]
        );
        expect(ketQua.maXe).toBe(9);
    });

    // Mục tiêu: kiểm tra "UT115 - Sua xe: khong doi trang thai, khong co gi de sua" | Mong đợi: báo lỗi và không mở transaction.
    test('UT115 - Sua xe: khong doi trang thai, khong co gi de sua', async () => {
        await expect(updateVehicle(1, { trangThai: 'SAN_SANG' })).rejects.toThrow('Không đổi trạng thái ở đây');
        await expect(updateVehicle(1, {})).rejects.toThrow('Không có thông tin cần sửa');
        await expect(updateVehicle(1, { soCho: 0 })).rejects.toThrow('Số chỗ phải là số nguyên dương');
        expect(db.transaction).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "UT116 - Sua xe: km moi nho hon km hien tai" | Mong đợi: báo lỗi và không UPDATE.
    test('UT116 - Sua xe: km moi nho hon km hien tai', async () => {
        tx.query
            .mockResolvedValueOnce([]) // FOR UPDATE
            .mockResolvedValueOnce([{ maXe: 1, soKmDaChay: 5000, trangThai: 'SAN_SANG' }]);
        await expect(updateVehicle(1, { soKmDaChay: 100 })).rejects.toThrow('Số km không được nhỏ hơn số km hiện tại');
        expect(tx.execute).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "UT117 - Sua xe: bien so trung xe khac" | Mong đợi: báo lỗi: Biển số xe đã tồn tại và không UPDATE.
    test('UT117 - Sua xe: bien so trung xe khac', async () => {
        tx.query
            .mockResolvedValueOnce([]) // FOR UPDATE
            .mockResolvedValueOnce([{ maXe: 1, soKmDaChay: 0, trangThai: 'SAN_SANG' }])
            .mockResolvedValueOnce([{ maXe: 2 }]); // xe khac da dung bien so nay
        await expect(updateVehicle(1, { bienSoXe: 'tst-2' })).rejects.toThrow('Biển số xe đã tồn tại');
        expect(tx.execute).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "UT118 - Sua xe hop le: chi UPDATE cac cot duoc gui len" | Mong đợi: gọi UPDATE với đúng cột và tham số.
    test('UT118 - Sua xe hop le: chi UPDATE cac cot duoc gui len', async () => {
        tx.query
            .mockResolvedValueOnce([]) // FOR UPDATE
            .mockResolvedValueOnce([{ maXe: 1, soKmDaChay: 0, trangThai: 'SAN_SANG' }])
            .mockResolvedValueOnce([{ maXe: 1, mauXe: 'Xanh', soKmDaChay: 1200 }]); // ket qua
        await updateVehicle(1, { mauXe: 'Xanh', soKmDaChay: 1200 });
        expect(tx.execute).toHaveBeenCalledWith(
            'UPDATE xe SET mauXe = ?, soKmDaChay = ? WHERE maXe = ?',
            ['Xanh', 1200, 1]
        );
    });
});
