import 'server-only';
import { MongoClient, type Db } from 'mongodb';

const uri = process.env.MONGODB_URI;
const databaseName = process.env.MONGODB_DB || 'FAMS';

type MongoCache = typeof globalThis & {
    famsMongoClient?: MongoClient;
    famsMongoPromise?: Promise<MongoClient>;
    famsMongoDb?: Db;
    famsAssetIndexPromise?: Promise<void>;
    famsActivityIndexPromise?: Promise<void>;
    famsLandingContentIndexPromise?: Promise<void>;
    famsEmailVerificationIndexPromise?: Promise<void>;
    famsOperationIndexPromise?: Promise<void>;
};

const cache = globalThis as MongoCache;

function ensureAssetIndexes(db: Db) {
    cache.famsAssetIndexPromise ??= Promise.all([
        db.collection('assets').createIndex(
            { code: 1 },
            { unique: true, name: 'assets_code_unique' },
        ),
        db.collection('assets').createIndex(
            { 'units.code': 1 },
            { unique: true, name: 'assets_unit_code_unique' },
        ),
        db.collection('assets').createIndex(
            { demoSeedKey: 1 },
            {
                unique: true,
                partialFilterExpression: {
                    demoSeedKey: { $type: 'string' },
                },
                name: 'assets_demo_seed_key_unique',
            },
        ),
    ])
        .then(() => undefined)
        .catch((error: unknown) => {
            cache.famsAssetIndexPromise = undefined;
            throw error;
        });
    return cache.famsAssetIndexPromise;
}

function ensureActivityIndexes(db: Db) {
    cache.famsActivityIndexPromise ??= Promise.all([
        db.collection('activity_logs').createIndex(
            { expiresAt: 1 },
            { expireAfterSeconds: 0, name: 'activity_log_expiry' },
        ),
        db.collection('activity_logs').createIndex(
            { createdAt: -1 },
            { name: 'activity_log_created_at' },
        ),
        db.collection('activity_logs').createIndex(
            { actorId: 1, createdAt: -1 },
            { name: 'activity_log_actor_created_at' },
        ),
        db.collection('notifications').createIndex(
            { userId: 1, createdAt: -1 },
            { name: 'notification_user_created_at' },
        ),
    ])
        .then(() => undefined)
        .catch((error: unknown) => {
            cache.famsActivityIndexPromise = undefined;
            throw error;
        });
    return cache.famsActivityIndexPromise;
}

function ensureLandingContentIndexes(db: Db) {
    cache.famsLandingContentIndexPromise ??= Promise.all([
        db.collection('landing_articles').createIndex(
            { isPublished: 1, sortOrder: 1, createdAt: -1 },
            { name: 'landing_articles_published_order' },
        ),
        db.collection('landing_faqs').createIndex(
            { showOnLanding: 1, sortOrder: 1 },
            { name: 'landing_faqs_visible_order' },
        ),
        db.collection('landing_testimonials').createIndex(
            { showOnLanding: 1, sortOrder: 1, createdAt: 1 },
            { name: 'landing_testimonials_visible_order' },
        ),
        db.collection('landing_subscribers').createIndex(
            { email: 1 },
            { unique: true, name: 'landing_subscribers_email_unique' },
        ),
        db.collection('landing_subscribers').createIndex(
            { subscribedAt: -1 },
            { name: 'landing_subscribers_subscribed_at' },
        ),
        db.collection('contact_submissions').createIndex(
            { status: 1, createdAt: -1 },
            { name: 'contact_submissions_status_created_at' },
        ),
    ])
        .then(() => undefined)
        .catch((error: unknown) => {
            cache.famsLandingContentIndexPromise = undefined;
            throw error;
        });
    return cache.famsLandingContentIndexPromise;
}

function ensureEmailVerificationIndexes(db: Db) {
    cache.famsEmailVerificationIndexPromise ??= Promise.all([
        db.collection('email_verification_codes').createIndex(
            { email: 1 },
            { unique: true, name: 'email_verification_email_unique' },
        ),
        db.collection('email_verification_codes').createIndex(
            { expiresAt: 1 },
            { expireAfterSeconds: 0, name: 'email_verification_expiry' },
        ),
    ])
        .then(() => undefined)
        .catch((error: unknown) => {
            cache.famsEmailVerificationIndexPromise = undefined;
            throw error;
        });
    return cache.famsEmailVerificationIndexPromise;
}

function ensureOperationIndexes(db: Db) {
    cache.famsOperationIndexPromise ??= Promise.all([
        db.collection('auth_sessions').createIndex(
            { userId: 1, expiresAt: 1, lastSeenAt: -1 },
            { name: 'auth_sessions_user_active_seen' },
        ),
        db.collection('borrowings').createIndex(
            { approvalStatus: 1, borrowDate: 1 },
            { name: 'borrowings_approval_date' },
        ),
        db.collection('auth_sessions').createIndex(
            { userId: 1, expiresAt: 1, lastSeenAt: -1 },
            { name: 'auth_sessions_user_active_seen' },
        ),
        db.collection('borrowings').createIndex(
            { userId: 1, createdAt: -1 },
            { name: 'borrowings_user_created_at' },
        ),
        db.collection('auth_sessions').createIndex(
            { userId: 1, expiresAt: 1, lastSeenAt: -1 },
            { name: 'auth_sessions_user_active_seen' },
        ),
        db.collection('borrowings').createIndex(
            { createdAt: -1 },
            { name: 'borrowings_created_at' },
        ),
        db.collection('auth_sessions').createIndex(
            { userId: 1, expiresAt: 1, lastSeenAt: -1 },
            { name: 'auth_sessions_user_active_seen' },
        ),
        db.collection('borrowings').createIndex(
            { borrowDate: 1, returnDate: 1 },
            { name: 'borrowings_schedule_range' },
        ),
        db.collection('returns').createIndex(
            { borrowingId: 1 },
            { name: 'returns_borrowing_id' },
        ),
        db.collection('returns').createIndex(
            { userId: 1, submittedAt: -1 },
            { name: 'returns_user_submitted_at' },
        ),
        db.collection('returns').createIndex(
            { submittedAt: -1 },
            { name: 'returns_submitted_at' },
        ),
        db.collection('complaints').createIndex(
            { assetId: 1, status: 1 },
            { name: 'complaints_asset_status' },
        ),
        db.collection('complaints').createIndex(
            { status: 1, createdAt: -1 },
            { name: 'complaints_status_created_at' },
        ),
        db.collection('complaints').createIndex(
            { userId: 1, createdAt: -1 },
            { name: 'complaints_user_created_at' },
        ),
        db.collection('assets').createIndex(
            { status: 1 },
            { name: 'assets_status' },
        ),
        db.collection('assets').createIndex(
            { category: 1, status: 1 },
            { name: 'assets_category_status' },
        ),
    ])
        .then(() => undefined)
        .catch((error: unknown) => {
            cache.famsOperationIndexPromise = undefined;
            throw error;
        });
    return cache.famsOperationIndexPromise;
}

export async function getDb(): Promise<Db> {
    if (cache.famsMongoDb) {
        await Promise.all([
            ensureAssetIndexes(cache.famsMongoDb),
            ensureActivityIndexes(cache.famsMongoDb),
            ensureLandingContentIndexes(cache.famsMongoDb),
            ensureEmailVerificationIndexes(cache.famsMongoDb),
            ensureOperationIndexes(cache.famsMongoDb),
        ]);
        return cache.famsMongoDb;
    }
    if (!uri) throw new Error('MONGODB_URI belum dikonfigurasi.');

    cache.famsMongoPromise ??= (async () => {
        const client =
            cache.famsMongoClient ??
            new MongoClient(uri, {
                maxPoolSize: 20,
                minPoolSize: 2,
                serverSelectionTimeoutMS: 5000,
                connectTimeoutMS: 5000,
            });
        cache.famsMongoClient = client;
        await client.connect();
        return client;
    })().catch((error: unknown) => {
        cache.famsMongoPromise = undefined;
        cache.famsMongoClient = undefined;
        throw error;
    });

    const client = await cache.famsMongoPromise;
    const db = client.db(databaseName);
    await Promise.all([
        db.collection('users').createIndex(
            { email: 1 },
            { unique: true, name: 'users_email_unique' },
        ),
        db.collection('users').createIndex(
            { identity_number: 1 },
            {
                unique: true,
                partialFilterExpression: {
                    identity_number: { $type: 'string' },
                },
                name: 'users_identity_number_unique',
            },
        ),
        db.collection('password_reset_codes').createIndex(
            { email: 1 },
            { unique: true, name: 'password_reset_email_unique' },
        ),
        db.collection('password_reset_codes').createIndex(
            { expiresAt: 1 },
            { expireAfterSeconds: 0, name: 'password_reset_expiry' },
        ),
        db.collection('email_verification_codes').createIndex(
            { email: 1 },
            { unique: true, name: 'email_verification_email_unique' },
        ),
        db.collection('email_verification_codes').createIndex(
            { expiresAt: 1 },
            { expireAfterSeconds: 0, name: 'email_verification_expiry' },
        ),
        db.collection('auth_sessions').createIndex(
            { expiresAt: 1 },
            { expireAfterSeconds: 0, name: 'auth_session_expiry' },
        ),
        db.collection('profile_photo_uploads').createIndex(
            { uploadId: 1, index: 1 },
            { unique: true, name: 'profile_photo_chunk_unique' },
        ),
        db.collection('profile_photo_uploads').createIndex(
            { expiresAt: 1 },
            { expireAfterSeconds: 0, name: 'profile_photo_upload_expiry' },
        ),
        db.collection('auth_rate_limits').createIndex(
            { updatedAt: 1 },
            { expireAfterSeconds: 86400, name: 'auth_rate_limit_expiry' },
        ),
        db.collection('organizations').createIndex(
            { code: 1 },
            { unique: true, name: 'organizations_code_unique' },
        ),
        db.collection('assets').createIndex(
            { code: 1 },
            { unique: true, name: 'assets_code_unique' },
        ),
        db.collection('assets').createIndex(
            { 'units.code': 1 },
            { unique: true, name: 'assets_unit_code_unique' },
        ),
        db.collection('assets').createIndex(
            { demoSeedKey: 1 },
            {
                unique: true,
                partialFilterExpression: {
                    demoSeedKey: { $type: 'string' },
                },
                name: 'assets_demo_seed_key_unique',
            },
        ),
        db.collection('activity_logs').createIndex(
            { expiresAt: 1 },
            { expireAfterSeconds: 0, name: 'activity_log_expiry' },
        ),
        db.collection('activity_logs').createIndex(
            { createdAt: -1 },
            { name: 'activity_log_created_at' },
        ),
        db.collection('activity_logs').createIndex(
            { actorId: 1, createdAt: -1 },
            { name: 'activity_log_actor_created_at' },
        ),
        db.collection('notifications').createIndex(
            { userId: 1, createdAt: -1 },
            { name: 'notification_user_created_at' },
        ),
        db.collection('landing_articles').createIndex(
            { isPublished: 1, sortOrder: 1, createdAt: -1 },
            { name: 'landing_articles_published_order' },
        ),
        db.collection('landing_faqs').createIndex(
            { showOnLanding: 1, sortOrder: 1 },
            { name: 'landing_faqs_visible_order' },
        ),
        db.collection('landing_testimonials').createIndex(
            { showOnLanding: 1, sortOrder: 1, createdAt: 1 },
            { name: 'landing_testimonials_visible_order' },
        ),
        db.collection('landing_subscribers').createIndex(
            { email: 1 },
            { unique: true, name: 'landing_subscribers_email_unique' },
        ),
        db.collection('landing_subscribers').createIndex(
            { subscribedAt: -1 },
            { name: 'landing_subscribers_subscribed_at' },
        ),
        db.collection('contact_submissions').createIndex(
            { status: 1, createdAt: -1 },
            { name: 'contact_submissions_status_created_at' },
        ),
    ]);
    cache.famsMongoDb = db;
    cache.famsAssetIndexPromise = Promise.resolve();
    cache.famsActivityIndexPromise = Promise.resolve();
    cache.famsLandingContentIndexPromise = Promise.resolve();
    cache.famsEmailVerificationIndexPromise = Promise.resolve();
    await ensureOperationIndexes(db);
    return db;
}
