import { jest, describe, test, expect, beforeEach } from '@jest/globals';

// File này kiểm tra doi trang thai xe bằng Jest; src/db.js được thay bằng mock nên không cần MySQL.
const db = { query: jest.fn(), execute: jest.fn(), transaction: jest.fn() };
const tx = { query: jest.fn(), execute: jest.fn() };
jest.unstable_mockModule('../db.js', () => db);

const { changeVehicleStatus } = await import('../services/trang-thai-xe.js');

beforeEach(() => {
    jest.resetAllMocks();
    db.transaction.mockImplementation(async (callback) => callback(tx));
    tx.execute.mockResolvedValue({ insertId: 5, affectedRows: 1 });
});

describe('Unit Test - doi trang thai xe', () => {
    // Mục tiêu: kiểm tra "UT119 - Doi trang thai: gia tri khong hop le" | Mong đợi: báo lỗi và không mở transaction.
    test('UT119 - Doi trang thai: gia tri khong hop le', async () => {
        await expect(changeVehicleStatus(1, 'ABC')).rejects.toThrow('Trạng thái xe không hợp lệ');
        expect(db.transaction).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "UT120 - Doi trang thai: xe dang thue / dang bao tri khong doi duoc" | Mong đợi: báo lỗi tương ứng và không UPDATE.
    test('UT120 - Doi trang thai: xe dang thue / dang bao tri khong doi duoc', async () => {
        tx.query
            .mockResolvedValueOnce([]).mockResolvedValueOnce([{ maXe: 1, trangThai: 'DANG_THUE' }])
            .mockResolvedValueOnce([]).mockResolvedValueOnce([{ maXe: 1, trangThai: 'DANG_BAO_TRI' }]);
        await expect(changeVehicleStatus(1, 'NGUNG_HOAT_DONG')).rejects.toThrow('Xe đang được thuê, không thể đổi trạng thái');
        await expect(changeVehicleStatus(1, 'SAN_SANG')).rejects.toThrow('Xe đang bảo trì');
        expect(tx.execute).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "UT121 - Doi trang thai: khong cho dat thu cong DANG_THUE / DANG_BAO_TRI" | Mong đợi: báo lỗi tương ứng.
    test('UT121 - Doi trang thai: khong cho dat thu cong DANG_THUE / DANG_BAO_TRI', async () => {
        tx.query
            .mockResolvedValueOnce([]).mockResolvedValueOnce([{ maXe: 1, trangThai: 'SAN_SANG' }])
            .mockResolvedValueOnce([]).mockResolvedValueOnce([{ maXe: 1, trangThai: 'SAN_SANG' }]);
        await expect(changeVehicleStatus(1, 'DANG_THUE')).rejects.toThrow('Trạng thái DANG_THUE do module');
        await expect(changeVehicleStatus(1, 'DANG_BAO_TRI')).rejects.toThrow('Hãy dùng startMaintenance');
        expect(tx.execute).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "UT122 - Doi trang thai hop le SAN_SANG -> NGUNG_HOAT_DONG; doi sang chinh no thi bao loi" | Mong đợi: gọi UPDATE đúng; trùng trạng thái báo lỗi.
    test('UT122 - Doi trang thai hop le SAN_SANG -> NGUNG_HOAT_DONG; doi sang chinh no thi bao loi', async () => {
        tx.query
            .mockResolvedValueOnce([]).mockResolvedValueOnce([{ maXe: 1, trangThai: 'SAN_SANG' }])
            .mockResolvedValueOnce([{ maXe: 1, trangThai: 'NGUNG_HOAT_DONG' }])
            .mockResolvedValueOnce([]).mockResolvedValueOnce([{ maXe: 1, trangThai: 'SAN_SANG' }]);
        const ketQua = await changeVehicleStatus(1, 'NGUNG_HOAT_DONG');
        expect(tx.execute).toHaveBeenCalledWith('UPDATE xe SET trangThai = ? WHERE maXe = ?', ['NGUNG_HOAT_DONG', 1]);
        expect(ketQua.trangThai).toBe('NGUNG_HOAT_DONG');
        await expect(changeVehicleStatus(1, 'SAN_SANG')).rejects.toThrow('Xe đã ở trạng thái này');
    });
});
