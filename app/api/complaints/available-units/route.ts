import { withActivity } from '@/lib/server/activity';
import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { getSessionUser } from '@/lib/server/auth';
import { getBorrowingAssetAvailability } from '@/lib/server/borrowing-availability';
import { getDb } from '@/lib/server/db';
import { reportManagementError } from '@/lib/server/management';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type AssetSelection = { id: string; quantity: number };

function parseSelections(value: unknown): AssetSelection[] | null {
    if (!Array.isArray(value) || value.length < 1 || value.length > 20) {
        return null;
    }

    const selections = value.map((item) => {
        if (
            typeof item !== 'object' ||
            item === null ||
            !('id' in item) ||
            typeof item.id !== 'string' ||
            !ObjectId.isValid(item.id) ||
            !('quantity' in item) ||
            typeof item.quantity !== 'number' ||
            !Number.isSafeInteger(item.quantity) ||
            item.quantity < 1
        ) {
            return null;
        }
        return { id: item.id, quantity: item.quantity };
    });

    if (selections.some((selection) => selection === null)) return null;
    const parsed = selections.filter(
        (selection): selection is AssetSelection => selection !== null,
    );
    return new Set(parsed.map((selection) => selection.id)).size ===
        parsed.length
        ? parsed
        : null;
}

async function POSTHandler(request: Request) {
    try {
        const user = await getSessionUser();
        if (!user || !ObjectId.isValid(user.id)) {
            return NextResponse.json(
                { message: 'Sesi tidak valid. Silakan masuk kembali.' },
                { status: 401 },
            );
        }

        let payload: unknown;
        try {
            payload = await request.json();
        } catch {
            return NextResponse.json(
                { message: 'Daftar aset tidak valid.' },
                { status: 400 },
            );
        }
        const selections =
            typeof payload === 'object' &&
            payload !== null &&
            'assets' in payload
                ? parseSelections(payload.assets)
                : null;
        if (!selections) {
            return NextResponse.json(
                { message: 'Pilih aset dan jumlah unit yang valid.' },
                { status: 422 },
            );
        }

        const availability = await getBorrowingAssetAvailability(
            await getDb(),
            undefined,
            selections.map(({ id }) => new ObjectId(id)),
        );
        const availabilityById = new Map(
            availability.map((asset) => [asset.id, asset]),
        );
        for (const selection of selections) {
            const asset = availabilityById.get(selection.id);
            if (
                !asset ||
                asset.status === 'Tidak Aktif' ||
                asset.availableQuantity < selection.quantity
            ) {
                return NextResponse.json(
                    {
                        message: asset
                            ? `Unit ${asset.name} tidak lagi tersedia sebanyak jumlah yang diminta.`
                            : 'Salah satu aset tidak ditemukan.',
                    },
                    { status: 409 },
                );
            }
        }

        return NextResponse.json({
            assets: selections.map((selection) => {
                const asset = availabilityById.get(selection.id);
                return {
                    assetId: selection.id,
                    availableQuantity: asset?.availableQuantity ?? 0,
                    availabilityStatus:
                        asset?.availabilityStatus ?? 'Tidak ditemukan',
                    statusBreakdown: asset?.statusBreakdown ?? [],
                    units:
                        asset?.availableUnits.map((unit) => ({
                            id: unit.id,
                            code: unit.code,
                        })) ?? [],
                };
            }),
        });
    } catch (error) {
        return reportManagementError(
            'maintenance unit availability',
            error,
        );
    }
}

export const POST = withActivity(POSTHandler);
