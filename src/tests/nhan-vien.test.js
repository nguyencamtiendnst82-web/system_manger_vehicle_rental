import { jest, describe, test, expect, beforeEach } from '@jest/globals';

// Unit test cho services/nhan-vien.js (Phommaket Hatsady) bằng Jest.
// src/db.js được thay bằng mock nên không cần MySQL; test tích hợp thật nằm ở integration/nhan-vien.integration.js.
const db = { query: jest.fn(), execute: jest.fn(), transaction: jest.fn() };
const tx = { query: jest.fn(), execute: jest.fn() };
jest.unstable_mockModule('../db.js', () => db);

const { addEmployee, deleteEmployee, searchEmployees } = await import('../services/nhan-vien.js');

beforeEach(() => {
    jest.resetAllMocks();
    db.transaction.mockImplementation(async (callback) => callback(tx));
    tx.execute.mockResolvedValue({ affectedRows: 1 });
});

// =====================================================
// addEmployee
// =====================================================
describe('Unit Test - Them nhan vien (addEmployee)', () => {
    // Mục tiêu: kiểm tra "NVU01 - Ho ten thieu hoac rong" | Mong đợi: báo lỗi: Họ tên không được để trống và không ghi DB.
    test('NVU01 - Ho ten thieu hoac rong', async () => {
        await expect(addEmployee({ SDT: '0912345678' })).rejects.toThrow('Họ tên không được để trống');
        await expect(addEmployee({ hoTen: '   ' })).rejects.toThrow('Họ tên không được để trống');
        expect(db.execute).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "NVU02 - So dien thoai sai dinh dang" | Mong đợi: báo lỗi: Số điện thoại không hợp lệ.
    test('NVU02 - So dien thoai sai dinh dang', async () => {
        for (const sdt of ['12345', '1234567890', '091234567', '09123456789', 'abcdefghij']) {
            await expect(addEmployee({ hoTen: 'An', SDT: sdt })).rejects.toThrow('Số điện thoại không hợp lệ');
        }
        expect(db.execute).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "NVU03 - Email sai dinh dang" | Mong đợi: báo lỗi: Email không hợp lệ.
    test('NVU03 - Email sai dinh dang', async () => {
        for (const email of ['abc', 'abc@', '@x.com', 'a b@x.com']) {
            await expect(addEmployee({ hoTen: 'An', email })).rejects.toThrow('Email không hợp lệ');
        }
        expect(db.execute).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "NVU04 - Them day du thong tin" | Mong đợi: gọi INSERT với dữ liệu đã cắt khoảng trắng và trả về dòng vừa thêm.
    test('NVU04 - Them day du thong tin', async () => {
        db.execute.mockResolvedValueOnce({ insertId: 7 });
        db.query.mockResolvedValueOnce([{ maNV: 7, hoTen: 'An', SDT: '0912345678', email: 'an@x.com' }]);
        const ketQua = await addEmployee({ hoTen: ' An ', SDT: ' 0912345678 ', email: ' an@x.com ' });
        expect(db.execute).toHaveBeenCalledWith(
            'INSERT INTO nhan_vien (hoTen, SDT, email) VALUES (?, ?, ?)',
            ['An', '0912345678', 'an@x.com']
        );
        expect(ketQua.maNV).toBe(7);
    });

    // Mục tiêu: kiểm tra "NVU05 - Khong nhap SDT va email thi luu NULL" | Mong đợi: gọi INSERT với NULL cho SDT và email.
    test('NVU05 - Khong nhap SDT va email thi luu NULL', async () => {
        db.execute.mockResolvedValueOnce({ insertId: 8 });
        db.query.mockResolvedValueOnce([{ maNV: 8, hoTen: 'Binh', SDT: null, email: null }]);
        await addEmployee({ hoTen: 'Binh' });
        expect(db.execute).toHaveBeenCalledWith(
            'INSERT INTO nhan_vien (hoTen, SDT, email) VALUES (?, ?, ?)',
            ['Binh', null, null]
        );
    });
});

// =====================================================
// deleteEmployee
// =====================================================
describe('Unit Test - Xoa nhan vien (deleteEmployee)', () => {
    // Mục tiêu: kiểm tra "NVU06 - Xoa nhan vien khong ton tai" | Mong đợi: báo lỗi: Không tìm thấy nhân viên.
    test('NVU06 - Xoa nhan vien khong ton tai', async () => {
        tx.query.mockResolvedValueOnce([]);
        await expect(deleteEmployee(99)).rejects.toThrow('Không tìm thấy nhân viên');
        expect(tx.execute).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "NVU07 - Khong xoa nhan vien da co hop dong" | Mong đợi: báo lỗi: Nhân viên đã có hợp đồng, không thể xóa.
    test('NVU07 - Khong xoa nhan vien da co hop dong', async () => {
        tx.query
            .mockResolvedValueOnce([{ maNV: 1, hoTen: 'An', SDT: null, email: null }])
            .mockResolvedValueOnce([{ n: 3 }]);
        await expect(deleteEmployee(1)).rejects.toThrow('Nhân viên đã có hợp đồng, không thể xóa');
        expect(tx.execute).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "NVU08 - Xoa nhan vien chua co hop dong" | Mong đợi: gọi DELETE đúng nhân viên và trả về nhân viên đã xóa.
    test('NVU08 - Xoa nhan vien chua co hop dong', async () => {
        const nv = { maNV: 9, hoTen: 'Chi', SDT: null, email: null };
        tx.query
            .mockResolvedValueOnce([nv])
            .mockResolvedValueOnce([{ n: 0 }]);
        const ketQua = await deleteEmployee(9);
        expect(tx.execute).toHaveBeenCalledWith('DELETE FROM nhan_vien WHERE maNV = ?', [9]);
        expect(ketQua).toEqual(nv);
    });
});

// =====================================================
// searchEmployees
// =====================================================
describe('Unit Test - Tim kiem nhan vien (searchEmployees)', () => {
    // Mục tiêu: kiểm tra "NVU09 - Khong co tu khoa thi lay tat ca" | Mong đợi: không có WHERE, sắp theo maNV.
    test('NVU09 - Khong co tu khoa thi lay tat ca', async () => {
        db.query.mockResolvedValue([]);
        await searchEmployees();
        await searchEmployees({ keyword: '   ' });
        for (const [sql, params] of db.query.mock.calls) {
            expect(sql).not.toMatch(/WHERE/);
            expect(sql).toMatch(/ORDER BY maNV/);
            expect(params).toEqual([]);
        }
    });

    // Mục tiêu: kiểm tra "NVU10 - Tu khoa tim theo ho ten, SDT hoac email" | Mong đợi: LIKE trên cả ba cột, tham số đã cắt khoảng trắng.
    test('NVU10 - Tu khoa tim theo ho ten, SDT hoac email', async () => {
        db.query.mockResolvedValue([{ maNV: 1 }]);
        const ketQua = await searchEmployees({ keyword: ' an ' });
        const [sql, params] = db.query.mock.calls[0];
        expect(sql).toMatch(/\(hoTen LIKE \? OR SDT LIKE \? OR email LIKE \?\)/);
        expect(params).toEqual(['%an%', '%an%', '%an%']);
        expect(ketQua).toEqual([{ maNV: 1 }]);
    });

    // Mục tiêu: kiểm tra "NVU11 - Ky tu dac biet trong tu khoa duoc escape" | Mong đợi: % và _ không thành ký tự đại diện.
    test('NVU11 - Ky tu dac biet trong tu khoa duoc escape', async () => {
        db.query.mockResolvedValue([]);
        await searchEmployees({ keyword: '5%_' });
        expect(db.query.mock.calls[0][1]).toEqual(['%5\\%\\_%', '%5\\%\\_%', '%5\\%\\_%']);
    });
});
