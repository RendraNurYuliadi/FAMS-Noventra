import { NextResponse } from 'next/server';
import { withActivity } from '@/lib/server/activity';
import { getDb } from '@/lib/server/db';
import {
    displayAsset,
    ensureAssetDataModel,
    type AssetDocument,
} from '@/lib/server/assets';
import { reportManagementError } from '@/lib/server/management';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ code: string }> };

async function GETHandler(_request: Request, { params }: RouteContext) {
    try {
        const { code } = await params;
        const normalizedCode = decodeURIComponent(code).trim().toUpperCase();
        if (!normalizedCode || normalizedCode.length > 40) {
            return NextResponse.json(
                { message: 'Kode aset tidak valid.' },
                { status: 400 },
            );
        }

        const db = await getDb();
        await ensureAssetDataModel(db);
        const asset = await db
            .collection<AssetDocument>('assets')
            .findOne({
                $or: [
                    { code: normalizedCode },
                    { 'units.code': normalizedCode },
                ],
            });
        if (!asset) {
            return NextResponse.json(
                { message: 'Aset tidak ditemukan.' },
                { status: 404 },
            );
        }

        const unit =
            asset.units?.find((item) => item.code === normalizedCode) ?? null;
        return NextResponse.json({
            asset: {
                ...displayAsset(asset),
                scannedUnit: unit,
            },
        });
    } catch (error) {
        return reportManagementError('public asset detail', error);
    }
}

export const GET = withActivity(GETHandler);
