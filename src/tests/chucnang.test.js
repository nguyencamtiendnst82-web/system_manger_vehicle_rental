import { jest, describe, test, expect, beforeEach, afterEach } from '@jest/globals';

// File này kiểm tra nghiệp vụ Quản lý (bảo trì, xóa xe) bằng Jest.
// src/db.js được thay bằng mock nên không cần MySQL. Test chạy trên các hàm thật trong src/services/*.
// =====================================================
// GIA LAP DB.JS (MOCK OBJECTS)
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

// Mock module db.js truoc khi import cac service
jest.unstable_mockModule('../db.js', () => db);

const {
    scheduleMaintenance,
    startMaintenance,
    startMaintenanceFromPlan,
    completeMaintenance,
    deleteVehicle,
    countVehiclesByStatus,
    getMaintenanceCostByVehicle,
    getMaintenanceCostByMonth,
    getMostRentedVehicles,
    ...cacHamKhac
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
// Nhóm này kiểm tra: Unit Test - Bao tri xe (scheduleMaintenance, startMaintenance, startMaintenanceFromPlan, completeMaintenance).
describe('Unit Test - Bao tri xe', () => {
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
            .mockResolvedValueOnce([{ n: 0 }]) // con phieu DANG_BAO_TRI khac
            .mockResolvedValueOnce([{ maXe: 1, trangThai: 'DANG_BAO_TRI' }]) // getVehicleOrThrow
            .mockResolvedValueOnce([{ maBT: 1, maXe: 1, trangThai: 'DA_HOAN_THANH', chiPhi: 450000 }]); // getMaintenanceOrThrow (sau)
        const ketQua = await completeMaintenance(1, 450000);
        expect(tx.execute).toHaveBeenCalledWith(
            expect.stringMatching(/UPDATE bao_tri[\s\S]*trangThai = 'DA_HOAN_THANH'[\s\S]*WHERE maBT = \? AND trangThai = 'DANG_BAO_TRI'/),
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

    // Mục tiêu: kiểm tra "UT84 - Khong cap nhat xe neu phieu bao tri vua bi hoan thanh" | Mong đợi: báo lỗi: Phiếu này đã hoàn thành và không ghi dữ liệu thêm.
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
            .mockResolvedValueOnce([{ n: 1 }]) // con 1 phieu dang bao tri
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

    // Mục tiêu: kiểm tra "UT100 - Phieu CHO_BAO_TRI chua bat dau thi khong hoan thanh duoc" | Mong đợi: báo lỗi: Phiếu bảo trì chưa bắt đầu và không ghi dữ liệu.
    test('UT100 - Phieu CHO_BAO_TRI chua bat dau thi khong hoan thanh duoc', async () => {
        tx.query.mockResolvedValueOnce([{ maBT: 1, maXe: 1, trangThai: 'CHO_BAO_TRI' }]);
        await expect(completeMaintenance(1)).rejects.toThrow('Phiếu bảo trì chưa bắt đầu');
        expect(tx.execute).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "UT101 - Lap lich bao tri tao phieu CHO_BAO_TRI, khong doi trang thai xe" | Mong đợi: gọi SQL với đúng dữ liệu.
    test('UT101 - Lap lich bao tri tao phieu CHO_BAO_TRI, khong doi trang thai xe', async () => {
        tx.query
            .mockResolvedValueOnce([]) // FOR UPDATE
            .mockResolvedValueOnce([{ maXe: 1, trangThai: 'SAN_SANG' }])
            .mockResolvedValueOnce([{ maBT: 5, maXe: 1, trangThai: 'CHO_BAO_TRI' }]);
        const ketQua = await scheduleMaintenance(1, 'Kiem tra phanh', '2099-03-01');
        expect(tx.execute).toHaveBeenCalledTimes(1);
        expect(tx.execute).toHaveBeenCalledWith(
            expect.stringContaining('INSERT INTO bao_tri'),
            [1, 'Kiem tra phanh', 0, '2099-03-01']
        );
        expect(ketQua.trangThai).toBe('CHO_BAO_TRI');
    });

    // Mục tiêu: kiểm tra "UT102 - Lap lich voi ngay khong hop le hoac chi phi am" | Mong đợi: báo lỗi và không mở transaction.
    test('UT102 - Lap lich voi ngay khong hop le hoac chi phi am', async () => {
        await expect(scheduleMaintenance(1, 'x', 'abc')).rejects.toThrow('Ngày bắt đầu bảo trì không hợp lệ');
        await expect(scheduleMaintenance(1, 'x', null)).rejects.toThrow('Ngày bắt đầu bảo trì không hợp lệ');
        await expect(scheduleMaintenance(1, 'x', '2099-03-01', -5)).rejects.toThrow('Chi phí bảo trì không hợp lệ');
        expect(db.transaction).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "UT103 - Khong lap lich cho xe ngung hoat dong" | Mong đợi: báo lỗi: Xe đã ngừng hoạt động và không ghi dữ liệu.
    test('UT103 - Khong lap lich cho xe ngung hoat dong', async () => {
        tx.query
            .mockResolvedValueOnce([]) // FOR UPDATE
            .mockResolvedValueOnce([{ maXe: 1, trangThai: 'NGUNG_HOAT_DONG' }]);
        await expect(scheduleMaintenance(1, 'x', '2099-03-01')).rejects.toThrow('Xe đã ngừng hoạt động');
        expect(tx.execute).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "UT104 - Bat dau bao tri tu lich: phieu va xe deu sang DANG_BAO_TRI" | Mong đợi: gọi SQL với đúng dữ liệu.
    test('UT104 - Bat dau bao tri tu lich: phieu va xe deu sang DANG_BAO_TRI', async () => {
        tx.query
            .mockResolvedValueOnce([{ maBT: 3, maXe: 1, trangThai: 'CHO_BAO_TRI' }]) // plan
            .mockResolvedValueOnce([]) // FOR UPDATE
            .mockResolvedValueOnce([{ maBT: 3, maXe: 1, trangThai: 'CHO_BAO_TRI' }]) // current
            .mockResolvedValueOnce([{ maXe: 1, trangThai: 'SAN_SANG' }]) // getVehicleOrThrow
            .mockResolvedValueOnce([]) // hop_dong sap toi
            .mockResolvedValueOnce([{ maBT: 3, maXe: 1, trangThai: 'DANG_BAO_TRI' }]); // ket qua
        const ketQua = await startMaintenanceFromPlan(3);
        expect(tx.execute).toHaveBeenCalledWith(
            "UPDATE xe SET trangThai = 'DANG_BAO_TRI' WHERE maXe = ?",
            [1]
        );
        expect(tx.execute).toHaveBeenCalledWith(
            "UPDATE bao_tri SET trangThai = 'DANG_BAO_TRI', ngayBatDau = ? WHERE maBT = ?",
            [expect.any(Date), 3]
        );
        expect(ketQua.trangThai).toBe('DANG_BAO_TRI');
    });

    // Mục tiêu: kiểm tra "UT105 - Bat dau tu lich nhung phieu khong o trang thai CHO_BAO_TRI" | Mong đợi: báo lỗi và không ghi dữ liệu.
    test('UT105 - Bat dau tu lich nhung phieu khong o trang thai CHO_BAO_TRI', async () => {
        tx.query
            .mockResolvedValueOnce([{ maBT: 3, maXe: 1, trangThai: 'DANG_BAO_TRI' }])
            .mockResolvedValueOnce([]) // FOR UPDATE
            .mockResolvedValueOnce([{ maBT: 3, maXe: 1, trangThai: 'DANG_BAO_TRI' }]);
        await expect(startMaintenanceFromPlan(3)).rejects.toThrow('Phiếu bảo trì không ở trạng thái chờ bảo trì');
        expect(tx.execute).not.toHaveBeenCalled();
    });
});

// =====================================================
// 2. XOA XE
// =====================================================
// Nhóm này kiểm tra: Unit Test - Xoa xe (deleteVehicle).
describe('Unit Test - Xoa xe', () => {
    // Mục tiêu: kiểm tra "UT106 - Xoa xe chua co hop dong va phieu bao tri" | Mong đợi: gọi DELETE đúng xe và trả về xe đã xóa.
    test('UT106 - Xoa xe chua co hop dong va phieu bao tri', async () => {
        tx.query
            .mockResolvedValueOnce([]) // FOR UPDATE
            .mockResolvedValueOnce([{ maXe: 7, trangThai: 'SAN_SANG' }])
            .mockResolvedValueOnce([{ n: 0 }]) // hop_dong
            .mockResolvedValueOnce([{ n: 0 }]); // bao_tri
        const ketQua = await deleteVehicle(7);
        expect(tx.execute).toHaveBeenCalledWith('DELETE FROM xe WHERE maXe = ?', [7]);
        expect(ketQua.maXe).toBe(7);
    });

    // Mục tiêu: kiểm tra "UT107 - Khong xoa xe dang duoc thue" | Mong đợi: báo lỗi: Xe đang được thuê, không thể xóa.
    test('UT107 - Khong xoa xe dang duoc thue', async () => {
        tx.query
            .mockResolvedValueOnce([])
            .mockResolvedValueOnce([{ maXe: 7, trangThai: 'DANG_THUE' }]);
        await expect(deleteVehicle(7)).rejects.toThrow('Xe đang được thuê, không thể xóa');
        expect(tx.execute).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "UT108 - Khong xoa xe da co hop dong" | Mong đợi: báo lỗi: Xe đã có hợp đồng.
    test('UT108 - Khong xoa xe da co hop dong', async () => {
        tx.query
            .mockResolvedValueOnce([])
            .mockResolvedValueOnce([{ maXe: 7, trangThai: 'SAN_SANG' }])
            .mockResolvedValueOnce([{ n: 2 }]);
        await expect(deleteVehicle(7)).rejects.toThrow('Xe đã có hợp đồng, không thể xóa');
        expect(tx.execute).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "UT109 - Khong xoa xe da co phieu bao tri" | Mong đợi: báo lỗi: Xe đã có phiếu bảo trì.
    test('UT109 - Khong xoa xe da co phieu bao tri', async () => {
        tx.query
            .mockResolvedValueOnce([])
            .mockResolvedValueOnce([{ maXe: 7, trangThai: 'SAN_SANG' }])
            .mockResolvedValueOnce([{ n: 0 }])
            .mockResolvedValueOnce([{ n: 1 }]);
        await expect(deleteVehicle(7)).rejects.toThrow('Xe đã có phiếu bảo trì, không thể xóa');
        expect(tx.execute).not.toHaveBeenCalled();
    });

    // Mục tiêu: kiểm tra "UT110 - Xoa xe khong ton tai" | Mong đợi: báo lỗi: Không tìm thấy xe.
    test('UT110 - Xoa xe khong ton tai', async () => {
        tx.query
            .mockResolvedValueOnce([])
            .mockResolvedValueOnce([]);
        await expect(deleteVehicle(999)).rejects.toThrow('Không tìm thấy xe');
        expect(tx.execute).not.toHaveBeenCalled();
    });
});

// =====================================================
// 3. DIEM VAO CHUNG
// =====================================================
describe('Unit Test - chucnang.js gom du ham cua module Quan ly', () => {
    // Mục tiêu: kiểm tra "UT125 - chucnang.js export day du cac ham tu services/" | Mong đợi: mọi hàm đều là function; không còn hàm tìm xe trống của module khác.
    test('UT125 - chucnang.js export day du cac ham tu services/', () => {
        const tatCa = {
            scheduleMaintenance, startMaintenance, startMaintenanceFromPlan, completeMaintenance,
            deleteVehicle,
            countVehiclesByStatus, getMaintenanceCostByVehicle, getMaintenanceCostByMonth, getMostRentedVehicles,
            ...cacHamKhac,
        };
        for (const ten of [
            'addEmployee', 'deleteEmployee', 'searchEmployees',
            'addVehicleType', 'updateVehicleType', 'deleteVehicleType',
        ]) {
            expect(typeof tatCa[ten]).toBe('function');
        }
        expect(Object.values(tatCa).every((f) => typeof f === 'function')).toBe(true);
        expect(tatCa.findAvailableVehicles).toBeUndefined();
    });
});
