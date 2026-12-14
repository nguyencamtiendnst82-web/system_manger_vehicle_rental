import { jest, describe, test, expect, beforeEach } from '@jest/globals';

// Unit test cho services/loai-xe.js (Phạm Thị Phương Linh) bằng Jest.
// src/db.js được thay bằng mock nên không cần MySQL; test tích hợp thật nằm ở integration/loai-xe.integration.js.
const db = { query: jest.fn(), execute: jest.fn(), transaction: jest.fn() };
const tx = { query: jest.fn(), execute: jest.fn() };
jest.unstable_mockModule('../db.js', () => db);

const { addVehicleType, updateVehicleType, deleteVehicleType } = await import('../services/loai-xe.js');

beforeEach(() => {
    jest.resetAllMocks();
    db.transaction.mockImplementation(async (callback) => callback(tx));
    tx.execute.mockResolvedValue({ affectedRows: 1 });
});

// =====================================================
// addVehicleType
// =====================================================
describe('Unit Test - Them loai xe (addVehicleType)', () => {
    // Mục tiêu: kiểm tra "LXU01 - Ten loai xe thieu hoac rong" | Mong đợi: báo lỗi: Tên loại xe không được để trống và không truy vấn DB.
    test('LXU01 - Ten loai xe thieu hoac rong', async () => {
        await expect(addVehicleType({ hangXe: 'Ford' })).rejects.toThrow('Tên loại xe không được để trống');
        await expect(addVehicleType({ tenLoaiXe: '   ', hangXe: 'Ford' })).rejects.toThrow('Tên loại xe không được để trống');
        expect(db.query).not.toHaveBeenCalled();
        expect(db.execute).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "LXU02 - Hang xe thieu hoac rong" | Mong đợi: báo lỗi: Hãng xe không được để trống và không truy vấn DB.
    test('LXU02 - Hang xe thieu hoac rong', async () => {
        await expect(addVehicleType({ tenLoaiXe: 'Xe 9 cho' })).rejects.toThrow('Hãng xe không được để trống');
        await expect(addVehicleType({ tenLoaiXe: 'Xe 9 cho', hangXe: '' })).rejects.toThrow('Hãng xe không được để trống');
        expect(db.query).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "LXU03 - Trung ca ten loai va hang" | Mong đợi: báo lỗi: Loại xe đã tồn tại và không INSERT.
    test('LXU03 - Trung ca ten loai va hang', async () => {
        db.query.mockResolvedValueOnce([{ maLoaiXe: 1 }]);
        await expect(addVehicleType({ tenLoaiXe: 'Xe 4 cho', hangXe: 'Toyota' })).rejects.toThrow('Loại xe đã tồn tại');
        expect(db.execute).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "LXU04 - Them hop le: du lieu duoc cat khoang trang" | Mong đợi: gọi INSERT với đúng dữ liệu và trả về dòng vừa thêm.
    test('LXU04 - Them hop le: du lieu duoc cat khoang trang', async () => {
        db.query
            .mockResolvedValueOnce([]) // chua co loai xe trung
            .mockResolvedValueOnce([{ maLoaiXe: 6, tenLoaiXe: 'Xe 9 cho', hangXe: 'Ford' }]);
        db.execute.mockResolvedValueOnce({ insertId: 6 });
        const ketQua = await addVehicleType({ tenLoaiXe: '  Xe 9 cho ', hangXe: ' Ford ' });
        expect(db.execute).toHaveBeenCalledWith(
            'INSERT INTO loai_xe (tenLoaiXe, hangXe) VALUES (?, ?)',
            ['Xe 9 cho', 'Ford']
        );
        expect(ketQua).toEqual({ maLoaiXe: 6, tenLoaiXe: 'Xe 9 cho', hangXe: 'Ford' });
    });
});

// =====================================================
// updateVehicleType
// =====================================================
describe('Unit Test - Sua loai xe (updateVehicleType)', () => {
    // Mục tiêu: kiểm tra "LXU05 - Khong co gi de sua hoac du lieu rong" | Mong đợi: báo lỗi và không mở transaction.
    test('LXU05 - Khong co gi de sua hoac du lieu rong', async () => {
        await expect(updateVehicleType(1, {})).rejects.toThrow('Không có thông tin cần sửa');
        await expect(updateVehicleType(1)).rejects.toThrow('Không có thông tin cần sửa');
        await expect(updateVehicleType(1, { tenLoaiXe: ' ' })).rejects.toThrow('Tên loại xe không được để trống');
        await expect(updateVehicleType(1, { hangXe: '' })).rejects.toThrow('Hãng xe không được để trống');
        expect(db.transaction).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "LXU06 - Sua loai xe khong ton tai" | Mong đợi: báo lỗi: Không tìm thấy loại xe.
    test('LXU06 - Sua loai xe khong ton tai', async () => {
        tx.query.mockResolvedValueOnce([]);
        await expect(updateVehicleType(99, { hangXe: 'Honda' })).rejects.toThrow('Không tìm thấy loại xe');
        expect(tx.execute).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "LXU07 - Sua thanh loai xe da co" | Mong đợi: báo lỗi: Loại xe đã tồn tại và không UPDATE.
    test('LXU07 - Sua thanh loai xe da co', async () => {
        tx.query
            .mockResolvedValueOnce([{ maLoaiXe: 1, tenLoaiXe: 'Xe 4 cho', hangXe: 'Toyota' }])
            .mockResolvedValueOnce([{ maLoaiXe: 2 }]); // loai xe khac da co cung ten + hang
        await expect(updateVehicleType(1, { hangXe: 'Honda' })).rejects.toThrow('Loại xe đã tồn tại');
        expect(tx.execute).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "LXU08 - Chi sua hang, giu nguyen ten cu" | Mong đợi: gọi UPDATE với tên cũ và hãng mới.
    test('LXU08 - Chi sua hang, giu nguyen ten cu', async () => {
        tx.query
            .mockResolvedValueOnce([{ maLoaiXe: 1, tenLoaiXe: 'Xe 4 cho', hangXe: 'Toyota' }])
            .mockResolvedValueOnce([]) // khong trung
            .mockResolvedValueOnce([{ maLoaiXe: 1, tenLoaiXe: 'Xe 4 cho', hangXe: 'Honda' }]);
        const ketQua = await updateVehicleType(1, { hangXe: ' Honda ' });
        expect(tx.execute).toHaveBeenCalledWith(
            'UPDATE loai_xe SET tenLoaiXe = ?, hangXe = ? WHERE maLoaiXe = ?',
            ['Xe 4 cho', 'Honda', 1]
        );
        expect(ketQua.hangXe).toBe('Honda');
    });
});

// =====================================================
// deleteVehicleType
// =====================================================
describe('Unit Test - Xoa loai xe (deleteVehicleType)', () => {
    // Mục tiêu: kiểm tra "LXU09 - Xoa loai xe khong ton tai" | Mong đợi: báo lỗi: Không tìm thấy loại xe.
    test('LXU09 - Xoa loai xe khong ton tai', async () => {
        tx.query.mockResolvedValueOnce([]);
        await expect(deleteVehicleType(99)).rejects.toThrow('Không tìm thấy loại xe');
        expect(tx.execute).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "LXU10 - Khong xoa loai xe con xe" | Mong đợi: báo lỗi: Loại xe còn xe, không thể xóa.
    test('LXU10 - Khong xoa loai xe con xe', async () => {
        tx.query
            .mockResolvedValueOnce([{ maLoaiXe: 1, tenLoaiXe: 'Xe 4 cho', hangXe: 'Toyota' }])
            .mockResolvedValueOnce([{ n: 2 }]);
        await expect(deleteVehicleType(1)).rejects.toThrow('Loại xe còn xe, không thể xóa');
        expect(tx.execute).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "LXU11 - Xoa loai xe chua co xe" | Mong đợi: gọi DELETE đúng loại xe và trả về loại xe đã xóa.
    test('LXU11 - Xoa loai xe chua co xe', async () => {
        const loai = { maLoaiXe: 6, tenLoaiXe: 'Xe 9 cho', hangXe: 'Ford' };
        tx.query
            .mockResolvedValueOnce([loai])
            .mockResolvedValueOnce([{ n: 0 }]);
        const ketQua = await deleteVehicleType(6);
        expect(tx.execute).toHaveBeenCalledWith('DELETE FROM loai_xe WHERE maLoaiXe = ?', [6]);
        expect(ketQua).toEqual(loai);
    });
});
