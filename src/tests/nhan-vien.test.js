import { jest, describe, test, expect, beforeEach } from '@jest/globals';

// Unit test cho services/nhan-vien.js (Phommaket Hatsady) bằng Jest.
// src/db.js được thay bằng mock nên không cần MySQL; test tích hợp thật nằm ở integration/nhan-vien.integration.js.
const db = { query: jest.fn(), execute: jest.fn(), transaction: jest.fn() };
const tx = { query: jest.fn(), execute: jest.fn() };
jest.unstable_mockModule('../db.js', () => db);

const { addEmployee, updateEmployee, deleteEmployee } = await import('../services/nhan-vien.js');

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
// updateEmployee
// =====================================================
describe('Unit Test - Sua nhan vien (updateEmployee)', () => {
    // Mục tiêu: kiểm tra "NVU06 - Khong co gi de sua hoac du lieu sai" | Mong đợi: báo lỗi và không truy vấn DB.
    test('NVU06 - Khong co gi de sua hoac du lieu sai', async () => {
        await expect(updateEmployee(1, {})).rejects.toThrow('Không có thông tin cần sửa');
        await expect(updateEmployee(1)).rejects.toThrow('Không có thông tin cần sửa');
        await expect(updateEmployee(1, { hoTen: ' ' })).rejects.toThrow('Họ tên không được để trống');
        await expect(updateEmployee(1, { SDT: '123' })).rejects.toThrow('Số điện thoại không hợp lệ');
        await expect(updateEmployee(1, { email: 'abc' })).rejects.toThrow('Email không hợp lệ');
        expect(db.query).not.toHaveBeenCalled();
        expect(db.execute).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "NVU07 - Sua nhan vien khong ton tai" | Mong đợi: báo lỗi: Không tìm thấy nhân viên.
    test('NVU07 - Sua nhan vien khong ton tai', async () => {
        db.query.mockResolvedValueOnce([]);
        await expect(updateEmployee(99, { hoTen: 'An' })).rejects.toThrow('Không tìm thấy nhân viên');
        expect(db.execute).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "NVU08 - Chi sua SDT, giu nguyen ho ten va email cu" | Mong đợi: gọi UPDATE với giá trị cũ cho các trường không sửa.
    test('NVU08 - Chi sua SDT, giu nguyen ho ten va email cu', async () => {
        db.query
            .mockResolvedValueOnce([{ maNV: 3, hoTen: 'An', SDT: '0900000000', email: 'an@x.com' }])
            .mockResolvedValueOnce([{ maNV: 3, hoTen: 'An', SDT: '0911111111', email: 'an@x.com' }]);
        const ketQua = await updateEmployee(3, { SDT: '0911111111' });
        expect(db.execute).toHaveBeenCalledWith(
            'UPDATE nhan_vien SET hoTen = ?, SDT = ?, email = ? WHERE maNV = ?',
            ['An', '0911111111', 'an@x.com', 3]
        );
        expect(ketQua.SDT).toBe('0911111111');
    });

    // Mục tiêu: kiểm tra "NVU09 - Xoa email bang chuoi rong thi luu NULL" | Mong đợi: gọi UPDATE với email = NULL.
    test('NVU09 - Xoa email bang chuoi rong thi luu NULL', async () => {
        db.query
            .mockResolvedValueOnce([{ maNV: 3, hoTen: 'An', SDT: '0900000000', email: 'an@x.com' }])
            .mockResolvedValueOnce([{ maNV: 3, hoTen: 'An', SDT: '0900000000', email: null }]);
        await updateEmployee(3, { email: '' });
        expect(db.execute).toHaveBeenCalledWith(
            'UPDATE nhan_vien SET hoTen = ?, SDT = ?, email = ? WHERE maNV = ?',
            ['An', '0900000000', null, 3]
        );
    });
});

// =====================================================
// deleteEmployee
// =====================================================
describe('Unit Test - Xoa nhan vien (deleteEmployee)', () => {
    // Mục tiêu: kiểm tra "NVU10 - Xoa nhan vien khong ton tai" | Mong đợi: báo lỗi: Không tìm thấy nhân viên.
    test('NVU10 - Xoa nhan vien khong ton tai', async () => {
        tx.query.mockResolvedValueOnce([]);
        await expect(deleteEmployee(99)).rejects.toThrow('Không tìm thấy nhân viên');
        expect(tx.execute).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "NVU11 - Khong xoa nhan vien da co hop dong" | Mong đợi: báo lỗi: Nhân viên đã có hợp đồng, không thể xóa.
    test('NVU11 - Khong xoa nhan vien da co hop dong', async () => {
        tx.query
            .mockResolvedValueOnce([{ maNV: 1, hoTen: 'An', SDT: null, email: null }])
            .mockResolvedValueOnce([{ n: 3 }]);
        await expect(deleteEmployee(1)).rejects.toThrow('Nhân viên đã có hợp đồng, không thể xóa');
        expect(tx.execute).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "NVU12 - Xoa nhan vien chua co hop dong" | Mong đợi: gọi DELETE đúng nhân viên và trả về nhân viên đã xóa.
    test('NVU12 - Xoa nhan vien chua co hop dong', async () => {
        const nv = { maNV: 9, hoTen: 'Chi', SDT: null, email: null };
        tx.query
            .mockResolvedValueOnce([nv])
            .mockResolvedValueOnce([{ n: 0 }]);
        const ketQua = await deleteEmployee(9);
        expect(tx.execute).toHaveBeenCalledWith('DELETE FROM nhan_vien WHERE maNV = ?', [9]);
        expect(ketQua).toEqual(nv);
    });
});
