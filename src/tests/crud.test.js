import { jest, describe, test, expect, beforeEach } from '@jest/globals';

// Mock src/db.js thay cho cơ sở dữ liệu thật; các lời gọi SQL được ghi lại để kiểm tra.
// MODULES dùng một vòng lặp để chạy cùng bộ CRUD cho đủ 5 bảng trong crud/index.js.
// =====================================================
// UNIT TEST TANG CRUD (src/crud/*)
// Gia lap mysql2 (src/db.js), khong ket noi MySQL that.
// Kiem tra moi ham goi dung SQL, dung bang, dieu kien WHERE/ORDER BY/tham so.
// =====================================================

const db = {
    query: jest.fn(),
    execute: jest.fn(),
};

jest.unstable_mockModule('../db.js', () => db);

const crud = await import('../crud/index.js');

beforeEach(() => {
    jest.resetAllMocks();
});

// Moi module: ten module, ten bang MySQL, ten khoa chinh, ten 1 cot hop le de test create/update
const MODULES = [
    ['xe', 'xe', 'maXe', 'mauXe'],
    ['khachHang', 'khach_hang', 'maKH', 'hoTen'],
    ['nhanVien', 'nhan_vien', 'maNV', 'hoTen'],
    ['loaiXe', 'loai_xe', 'maLoaiXe', 'tenLoaiXe'],
    ['baoTri', 'bao_tri', 'maBT', 'noiDung'],
];

// Nhóm này kiểm tra: CRUD - index.js gom du 5 module.
describe('CRUD - index.js gom du 5 module', () => {
    // Mục tiêu: kiểm tra "CR00 - Export du 5 module, moi module co create/getAll/getById/update/remove" | Mong đợi: trả về kết quả đúng.
    test('CR00 - Export du 5 module, moi module co create/getAll/getById/update/remove', () => {
        expect(Object.keys(crud).sort()).toEqual(MODULES.map(([name]) => name).sort());
        for (const [name] of MODULES) {
            for (const fn of ['create', 'getAll', 'getById', 'update', 'remove']) {
                expect(typeof crud[name][fn]).toBe('function');
            }
        }
    });
});

// ----- 5 ham chuan cua tung module: moi module 1 test -----
for (const [name, table, pk, sampleField] of MODULES) {
    // Nhóm này kiểm tra: CRUD - module (table).
    describe(`CRUD - ${name} (${table})`, () => {
        // Mục tiêu: kiểm tra "CR01 - module: create / getAll / getById / update / remove goi dung bang va khoa chinh" | Mong đợi: gọi SQL với đúng dữ liệu.
        test(`CR01 - ${name}: create / getAll / getById / update / remove goi dung model va khoa chinh ${pk}`, async () => {
            const mod = crud[name];

            db.execute.mockResolvedValueOnce({ insertId: 1 });
            db.query.mockResolvedValueOnce([{ [pk]: 1 }]);
            expect(await mod.create({ [sampleField]: 'x' })).toEqual({ [pk]: 1 });
            expect(db.execute).toHaveBeenCalledWith(
                expect.stringContaining(`INSERT INTO ${table} (\`${sampleField}\`) VALUES (?)`),
                ['x']
            );

            db.query.mockResolvedValueOnce([]);
            await mod.getAll();
            expect(db.query).toHaveBeenLastCalledWith(`SELECT * FROM ${table} ORDER BY ${pk} ASC`);
            db.query.mockResolvedValueOnce([]);
            await mod.getAll({ take: 3, orderBy: { [pk]: 'desc' } }); // options ghi de orderBy
            expect(db.query).toHaveBeenLastCalledWith(`SELECT * FROM ${table} ORDER BY ${pk} DESC LIMIT 3`);

            db.query.mockResolvedValueOnce([{ [pk]: 5 }]);
            expect(await mod.getById(5)).toEqual({ [pk]: 5 });
            expect(db.query).toHaveBeenLastCalledWith(`SELECT * FROM ${table} WHERE ${pk} = ?`, [5]);

            db.execute.mockResolvedValueOnce({ affectedRows: 1 });
            db.query.mockResolvedValueOnce([{ [pk]: 5, [sampleField]: 'moi' }]);
            await mod.update(5, { [sampleField]: 'moi' });
            expect(db.execute).toHaveBeenLastCalledWith(
                `UPDATE ${table} SET \`${sampleField}\` = ? WHERE ${pk} = ?`,
                ['moi', 5]
            );

            db.query.mockResolvedValueOnce([{ [pk]: 5 }]);
            db.execute.mockResolvedValueOnce({ affectedRows: 1 });
            await mod.remove(5);
            expect(db.execute).toHaveBeenLastCalledWith(`DELETE FROM ${table} WHERE ${pk} = ?`, [5]);
        });
    });
}

// Nhóm này kiểm tra: CRUD - loi tu DB.
describe('CRUD - loi tu Prisma', () => {
    // Mục tiêu: kiểm tra "CR02 - Loi rang buoc (khoa ngoai/trung) cua DB duoc nem ra nguyen ven o moi module" | Mong đợi: báo lỗi: Unique constraint failed.
    test('CR02 - Loi rang buoc (khoa ngoai/trung) cua Prisma duoc nem ra nguyen ven o moi module', async () => {
        for (const [name, , pk, sampleField] of MODULES) {
            db.execute.mockRejectedValueOnce(new Error('Unique constraint failed'));
            await expect(crud[name].create({ [sampleField]: 'dup' })).rejects.toThrow('Unique constraint failed');

            db.query.mockResolvedValueOnce([{ [pk]: 1 }]);
            db.execute.mockRejectedValueOnce(new Error('Foreign key constraint failed'));
            await expect(crud[name].remove(1)).rejects.toThrow('Foreign key constraint failed');
        }
    });
});

// ----- Ham rieng cua tung module -----
// Nhóm này kiểm tra: CRUD - ham tim kiem/loc rieng.
describe('CRUD - ham tim kiem/loc rieng', () => {
    // Mục tiêu: kiểm tra "CR03 - xe.getByLicensePlate tim theo bienSoXe, kem loai xe" | Mong đợi: gọi SQL với đúng dữ liệu.
    test('CR03 - xe.getByLicensePlate tim theo bienSoXe, kem loai xe', async () => {
        db.query.mockResolvedValueOnce([]);
        await crud.xe.getByLicensePlate('43A-12345');
        expect(db.query).toHaveBeenCalledWith(
            expect.stringMatching(/FROM xe x[\s\S]*LEFT JOIN loai_xe lx[\s\S]*WHERE x\.bienSoXe = \?/),
            ['43A-12345']
        );
    });

    // Mục tiêu: kiểm tra "CR04 - xe.getByStatus loc theo trang thai, kem loai xe, sap theo maXe" | Mong đợi: gọi SQL với đúng dữ liệu.
    test('CR04 - xe.getByStatus loc theo trang thai, kem loai xe, sap theo maXe', async () => {
        db.query.mockResolvedValueOnce([]);
        await crud.xe.getByStatus('SAN_SANG');
        expect(db.query).toHaveBeenCalledWith(
            expect.stringMatching(/FROM xe x[\s\S]*LEFT JOIN loai_xe lx[\s\S]*WHERE x\.trangThai = \?[\s\S]*ORDER BY x\.maXe ASC/),
            ['SAN_SANG']
        );
    });

    // Mục tiêu: kiểm tra "CR05 - xe.updateStatus chi doi trangThai" | Mong đợi: gọi SQL với đúng dữ liệu.
    test('CR05 - xe.updateStatus chi doi trangThai', async () => {
        db.execute.mockResolvedValueOnce({ affectedRows: 1 });
        db.query.mockResolvedValueOnce([{ maXe: 3, trangThai: 'DANG_BAO_TRI' }]);
        await crud.xe.updateStatus(3, 'DANG_BAO_TRI');
        expect(db.execute).toHaveBeenCalledWith(
            'UPDATE xe SET trangThai = ? WHERE maXe = ?',
            ['DANG_BAO_TRI', 3]
        );
    });

    // Mục tiêu: kiểm tra "CR06 - khachHang.getByCCCD tim theo CCCD" | Mong đợi: gọi SQL với đúng dữ liệu.
    test('CR06 - khachHang.getByCCCD tim theo CCCD', async () => {
        db.query.mockResolvedValueOnce([]);
        await crud.khachHang.getByCCCD('201234567890');
        expect(db.query).toHaveBeenCalledWith(
            'SELECT * FROM khach_hang WHERE CCCD = ?',
            ['201234567890']
        );
    });

    // Mục tiêu: kiểm tra "CR07 - khachHang.searchByName tim theo ten chua tu khoa" | Mong đợi: gọi SQL với đúng dữ liệu.
    test('CR07 - khachHang.searchByName tim theo ten chua tu khoa', async () => {
        db.query.mockResolvedValueOnce([]);
        await crud.khachHang.searchByName('Nguyen');
        expect(db.query).toHaveBeenCalledWith(
            'SELECT * FROM khach_hang WHERE hoTen LIKE ? ORDER BY maKH ASC',
            ['%Nguyen%']
        );
    });

    // Mục tiêu: kiểm tra "CR13 - baoTri.getByVehicle: phieu moi nhat truoc" | Mong đợi: gọi SQL với đúng dữ liệu.
    test('CR13 - baoTri.getByVehicle: phieu moi nhat truoc', async () => {
        db.query.mockResolvedValueOnce([]);
        await crud.baoTri.getByVehicle(8);
        expect(db.query).toHaveBeenCalledWith(
            'SELECT * FROM bao_tri WHERE maXe = ? ORDER BY maBT DESC',
            [8]
        );
    });
});
