import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { NextResponse, type NextRequest } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const VIDEO_PATH = path.join(
    process.cwd(),
    'Video',
    'fams-alur-peminjaman-v2.mp4',
);

export async function GET(request: NextRequest) {
    try {
        const fileStat = await stat(VIDEO_PATH);
        const fileSize = fileStat.size;
        const range = request.headers.get('range');

        if (range) {
            const match = /bytes=(\d+)-(\d*)/.exec(range);
            if (!match) {
                return new NextResponse('Range tidak valid', {
                    status: 416,
                    headers: { 'Content-Range': `bytes */${fileSize}` },
                });
            }

            const start = Number(match[1]);
            const end = match[2] ? Math.min(Number(match[2]), fileSize - 1) : fileSize - 1;

            if (start >= fileSize || start > end) {
                return new NextResponse('Range di luar batas file', {
                    status: 416,
                    headers: { 'Content-Range': `bytes */${fileSize}` },
                });
            }

            const chunkSize = end - start + 1;
            const nodeStream = createReadStream(VIDEO_PATH, { start, end });
            const webStream = Readable.toWeb(nodeStream) as ReadableStream;

            return new NextResponse(webStream, {
                status: 206,
                headers: {
                    'Content-Range': `bytes ${start}-${end}/${fileSize}`,
                    'Accept-Ranges': 'bytes',
                    'Content-Length': String(chunkSize),
                    'Content-Type': 'video/mp4',
                    'Cache-Control': 'public, max-age=3600',
                },
            });
        }

        const nodeStream = createReadStream(VIDEO_PATH);
        const webStream = Readable.toWeb(nodeStream) as ReadableStream;

        return new NextResponse(webStream, {
            status: 200,
            headers: {
                'Content-Length': String(fileSize),
                'Accept-Ranges': 'bytes',
                'Content-Type': 'video/mp4',
                'Cache-Control': 'public, max-age=3600',
            },
        });
    } catch {
        return NextResponse.json(
            { message: 'Video tidak ditemukan.' },
            { status: 404 },
        );
    }
}
