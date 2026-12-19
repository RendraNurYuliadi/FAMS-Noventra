import { withActivity } from '@/lib/server/activity';
import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import {
    ensureAssetDataModel,
    generateAssetCode,
    generateAssetUnits,
    type AssetCategory,
    type AssetCondition,
    type AssetDocument,
    type AssetStatus,
} from '@/lib/server/assets';
import { getDb } from '@/lib/server/db';
import { reportManagementError, requireAdmin } from '@/lib/server/management';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const demoSeedBatch = 'demo-assets-v1';

type DemoAsset = {
    key: string;
    category: AssetCategory;
    name: string;
    locationName: string;
    type: string;
    brand: string;
    model: string;
    specification: string;
    unit: string;
    responsiblePerson: string;
    quantity: number;
    condition: AssetCondition;
    status: AssetStatus;
    acquisitionDate: string;
    price: number;
    fundingSource: string;
    description: string;
};

const demoAssets: DemoAsset[] = [
    {
        key: 'barang-laptop',
        category: 'Barang',
        name: 'Laptop Lenovo ThinkPad E14',
        locationName: 'Gedung A - Lantai 2',
        type: 'Komputer',
        brand: 'Lenovo',
        model: 'ThinkPad E14',
        specification: 'Intel Core i5, RAM 16 GB, SSD 512 GB',
        unit: 'Unit',
        responsiblePerson: 'Tim Teknologi Informasi',
        quantity: 12,
        condition: 'Baik',
        status: 'Tersedia',
        acquisitionDate: '2025-01-15',
        price: 13500000,
        fundingSource: 'APBN',
        description: 'Data dummy untuk pengujian inventaris.',
    },
    {
        key: 'barang-proyektor',
        category: 'Barang',
        name: 'Proyektor Epson EB-E01',
        locationName: 'Gedung A - Gudang Peralatan',
        type: 'Proyektor',
        brand: 'Epson',
        model: 'EB-E01',
        specification: 'LCD, resolusi XGA, 3300 lumen',
        unit: 'Unit',
        responsiblePerson: 'Bagian Sarana dan Prasarana',
        quantity: 3,
        condition: 'Baik',
        status: 'Tersedia',
        acquisitionDate: '2025-02-10',
        price: 6200000,
        fundingSource: 'APBN',
        description: 'Data dummy untuk pengujian inventaris.',
    },
    {
        key: 'barang-printer',
        category: 'Barang',
        name: 'Printer Canon PIXMA G3010',
        locationName: 'Gedung A - Administrasi',
        type: 'Printer',
        brand: 'Canon',
        model: 'PIXMA G3010',
        specification: 'Printer multifungsi ink tank, Wi-Fi',
        unit: 'Unit',
        responsiblePerson: 'Bagian Administrasi',
        quantity: 4,
        condition: 'Baik',
        status: 'Tersedia',
        acquisitionDate: '2025-03-05',
        price: 2800000,
        fundingSource: 'APBD',
        description: 'Data dummy untuk pengujian inventaris.',
    },
    {
        key: 'barang-kursi',
        category: 'Barang',
        name: 'Kursi Kerja Ergonomis',
        locationName: 'Gedung B - Lantai 1',
        type: 'Furniture',
        brand: 'Uno',
        model: 'Classic Mesh',
        specification: 'Sandaran jaring dan tinggi dapat disesuaikan',
        unit: 'Unit',
        responsiblePerson: 'Bagian Umum',
        quantity: 12,
        condition: 'Baik',
        status: 'Tersedia',
        acquisitionDate: '2025-04-12',
        price: 1850000,
        fundingSource: 'Mandiri',
        description: 'Data dummy untuk pengujian inventaris.',
    },
    {
        key: 'barang-mikroskop',
        category: 'Barang',
        name: 'Mikroskop Binokuler',
        locationName: 'Gedung C - Laboratorium',
        type: 'Peralatan Laboratorium',
        brand: 'Omax',
        model: 'M82ES',
        specification: 'Binokuler, pembesaran hingga 2000x',
        unit: 'Unit',
        responsiblePerson: 'Laboran',
        quantity: 2,
        condition: 'Baik',
        status: 'Tersedia',
        acquisitionDate: '2025-05-20',
        price: 4500000,
        fundingSource: 'Hibah',
        description: 'Data dummy untuk pengujian inventaris.',
    },
    {
        key: 'barang-switch',
        category: 'Barang',
        name: 'Switch Jaringan 24 Port',
        locationName: 'Gedung A - Ruang Server',
        type: 'Peralatan Jaringan',
        brand: 'TP-Link',
        model: 'TL-SG1024',
        specification: '24 port Gigabit Ethernet',
        unit: 'Unit',
        responsiblePerson: 'Tim Teknologi Informasi',
        quantity: 2,
        condition: 'Baik',
        status: 'Tersedia',
        acquisitionDate: '2025-06-02',
        price: 3200000,
        fundingSource: 'APBN',
        description: 'Data dummy untuk pengujian inventaris.',
    },
    {
        key: 'barang-tablet',
        category: 'Barang',
        name: 'Tablet Samsung Galaxy Tab S9 FE',
        locationName: 'Gedung A - Ruang Multimedia',
        type: 'Tablet',
        brand: 'Samsung',
        model: 'Galaxy Tab S9 FE',
        specification: 'Layar 10.9 inci, RAM 6 GB, penyimpanan 128 GB',
        unit: 'Unit',
        responsiblePerson: 'Tim Teknologi Informasi',
        quantity: 5,
        condition: 'Baik',
        status: 'Tersedia',
        acquisitionDate: '2025-07-14',
        price: 7800000,
        fundingSource: 'APBN',
        description: 'Data dummy untuk pengujian inventaris.',
    },
    {
        key: 'barang-kamera',
        category: 'Barang',
        name: 'Kamera Mirrorless Canon EOS R50',
        locationName: 'Gedung B - Studio Dokumentasi',
        type: 'Kamera',
        brand: 'Canon',
        model: 'EOS R50',
        specification: 'Sensor APS-C 24.2 MP dengan lensa kit 18-45 mm',
        unit: 'Unit',
        responsiblePerson: 'Tim Dokumentasi',
        quantity: 6,
        condition: 'Baik',
        status: 'Tersedia',
        acquisitionDate: '2025-08-03',
        price: 11500000,
        fundingSource: 'APBD',
        description: 'Data dummy untuk pengujian inventaris.',
    },
    {
        key: 'barang-mikrofon',
        category: 'Barang',
        name: 'Mikrofon Nirkabel Boya BY-WM4',
        locationName: 'Gedung A - Gudang Peralatan',
        type: 'Peralatan Audio',
        brand: 'Boya',
        model: 'BY-WM4',
        specification: 'Mikrofon nirkabel dua kanal untuk kegiatan dan presentasi',
        unit: 'Unit',
        responsiblePerson: 'Bagian Sarana dan Prasarana',
        quantity: 7,
        condition: 'Baik',
        status: 'Tersedia',
        acquisitionDate: '2025-08-21',
        price: 1650000,
        fundingSource: 'APBN',
        description: 'Data dummy untuk pengujian inventaris.',
    },
    {
        key: 'barang-speaker',
        category: 'Barang',
        name: 'Speaker Aktif JBL EON610',
        locationName: 'Gedung D - Ruang Serbaguna',
        type: 'Peralatan Audio',
        brand: 'JBL',
        model: 'EON610',
        specification: 'Speaker aktif 10 inci dengan konektivitas Bluetooth',
        unit: 'Unit',
        responsiblePerson: 'Bagian Umum',
        quantity: 8,
        condition: 'Baik',
        status: 'Tersedia',
        acquisitionDate: '2025-09-10',
        price: 6800000,
        fundingSource: 'APBD',
        description: 'Data dummy untuk pengujian inventaris.',
    },
    {
        key: 'barang-whiteboard',
        category: 'Barang',
        name: 'Papan Tulis Interaktif 65 Inci',
        locationName: 'Gedung C - Ruang Presentasi',
        type: 'Peralatan Presentasi',
        brand: 'ViewSonic',
        model: 'ViewBoard IFP6550',
        specification: 'Layar sentuh 4K UHD 65 inci untuk pembelajaran kolaboratif',
        unit: 'Unit',
        responsiblePerson: 'Bagian Akademik',
        quantity: 9,
        condition: 'Baik',
        status: 'Tersedia',
        acquisitionDate: '2025-10-05',
        price: 28500000,
        fundingSource: 'Hibah',
        description: 'Data dummy untuk pengujian inventaris.',
    },
    {
        key: 'ruangan-kelas',
        category: 'Ruangan',
        name: 'Ruang Kelas A-101',
        locationName: 'Gedung A',
        type: 'Ruang Kelas',
        brand: '',
        model: '',
        specification: 'Ruang kelas lantai 1',
        unit: 'Unit',
        responsiblePerson: 'Bagian Akademik',
        quantity: 1,
        condition: 'Baik',
        status: 'Tersedia',
        acquisitionDate: '2024-01-10',
        price: 0,
        fundingSource: 'APBN',
        description: 'Data dummy ruangan untuk pengujian inventaris.',
    },
    {
        key: 'ruangan-laboratorium',
        category: 'Ruangan',
        name: 'Laboratorium Komputer B-201',
        locationName: 'Gedung B',
        type: 'Laboratorium',
        brand: '',
        model: '',
        specification: 'Laboratorium komputer lantai 2',
        unit: 'Unit',
        responsiblePerson: 'Kepala Laboratorium',
        quantity: 1,
        condition: 'Baik',
        status: 'Tersedia',
        acquisitionDate: '2024-02-12',
        price: 0,
        fundingSource: 'APBN',
        description: 'Data dummy ruangan untuk pengujian inventaris.',
    },
    {
        key: 'ruangan-rapat',
        category: 'Ruangan',
        name: 'Ruang Rapat C-301',
        locationName: 'Gedung C',
        type: 'Ruang Rapat',
        brand: '',
        model: '',
        specification: 'Ruang rapat lantai 3',
        unit: 'Unit',
        responsiblePerson: 'Bagian Umum',
        quantity: 1,
        condition: 'Baik',
        status: 'Tersedia',
        acquisitionDate: '2024-03-15',
        price: 0,
        fundingSource: 'APBD',
        description: 'Data dummy ruangan untuk pengujian inventaris.',
    },
    {
        key: 'ruangan-dosen',
        category: 'Ruangan',
        name: 'Ruang Dosen A-205',
        locationName: 'Gedung A',
        type: 'Ruang Dosen',
        brand: '',
        model: '',
        specification: 'Ruang kerja dosen lantai 2',
        unit: 'Unit',
        responsiblePerson: 'Bagian Akademik',
        quantity: 1,
        condition: 'Baik',
        status: 'Tersedia',
        acquisitionDate: '2024-04-08',
        price: 0,
        fundingSource: 'APBN',
        description: 'Data dummy ruangan untuk pengujian inventaris.',
    },
    {
        key: 'ruangan-administrasi',
        category: 'Ruangan',
        name: 'Ruang Administrasi A-103',
        locationName: 'Gedung A',
        type: 'Ruang Administrasi',
        brand: '',
        model: '',
        specification: 'Ruang administrasi lantai 1',
        unit: 'Unit',
        responsiblePerson: 'Bagian Administrasi',
        quantity: 1,
        condition: 'Baik',
        status: 'Tersedia',
        acquisitionDate: '2024-05-11',
        price: 0,
        fundingSource: 'APBN',
        description: 'Data dummy ruangan untuk pengujian inventaris.',
    },
    {
        key: 'ruangan-serbaguna',
        category: 'Ruangan',
        name: 'Ruang Serbaguna D-001',
        locationName: 'Gedung D',
        type: 'Lainnya',
        brand: '',
        model: '',
        specification: 'Ruang serbaguna lantai dasar',
        unit: 'Unit',
        responsiblePerson: 'Bagian Umum',
        quantity: 1,
        condition: 'Baik',
        status: 'Tersedia',
        acquisitionDate: '2024-06-18',
        price: 0,
        fundingSource: 'Mandiri',
        description: 'Data dummy ruangan untuk pengujian inventaris.',
    },
];

function isDuplicateKey(error: unknown) {
    return (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 11000
    );
}

async function POSTHandler() {
    if (process.env.NODE_ENV !== 'development') {
        return NextResponse.json({ message: 'Not found.' }, { status: 404 });
    }

    try {
        const access = await requireAdmin();
        if (access.response) return access.response;

        const db = await getDb();
        await ensureAssetDataModel(db);
        const assets = db.collection<AssetDocument>('assets');
        await assets.createIndex(
            { demoSeedKey: 1 },
            {
                unique: true,
                partialFilterExpression: {
                    demoSeedKey: { $type: 'string' },
                },
                name: 'assets_demo_seed_key_unique',
            },
        );
        const now = new Date();
        let created = 0;

        for (const demo of demoAssets) {
            const { key, ...fields } = demo;
            const demoSeedKey = `${demoSeedBatch}:${key}`;
            if (await assets.findOne({ demoSeedKey }, { projection: { _id: 1 } })) {
                continue;
            }

            let code = generateAssetCode();
            while (await assets.findOne({ code })) {
                code = generateAssetCode();
            }
            const document: AssetDocument = {
                _id: new ObjectId(),
                code,
                ...fields,
                images: null,
                locationImages: null,
                units: generateAssetUnits(
                    code,
                    demo.quantity,
                    demo.condition,
                    demo.status,
                ),
                unitTrackingVersion: 1,
                demoSeedBatch,
                demoSeedKey,
                createdAt: now,
                updatedAt: now,
            };
            try {
                const result = await assets.updateOne(
                    { demoSeedKey },
                    { $setOnInsert: document },
                    { upsert: true },
                );
                created += result.upsertedCount;
            } catch (error) {
                if (!isDuplicateKey(error)) throw error;
                const existing = await assets.findOne(
                    { demoSeedKey },
                    { projection: { _id: 1 } },
                );
                if (!existing) throw error;
            }
        }

        return NextResponse.json({
            created,
            total: demoAssets.length,
            alreadySeeded: created === 0,
        });
    } catch (error) {
        return reportManagementError('demo asset seeding', error);
    }
}

export const POST = withActivity(POSTHandler);
