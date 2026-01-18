const mongoose = require('mongoose');

const MAX_FILE_SIZE = Number(process.env.MAX_FILE_SIZE || 2 * 1024 * 1024 * 1024); // 2GB default
const TRASH_TTL_DAYS = Number(process.env.TRASH_TTL_DAYS || 30);

const safeName = (v) => {
    if (typeof v !== 'string') return false;
    // Disallow path traversal, absolute paths, control chars
    if (v.includes('..') || v.includes('/') || v.includes('\\')) return false;
    if (/[\u0000-\u001F]/.test(v)) return false;
    return v.length > 0 && v.length <= 255;
};

const safeStorageKey = (v) => {
    if (typeof v !== 'string') return false;
    // Key path-like but safe: no traversal or leading slash
    if (v.startsWith('/') || v.includes('\\') || v.includes('..')) return false;
    return /^[a-zA-Z0-9/_\-.]{1,512}$/.test(v);
};

const mimeRegex = /^[a-zA-Z0-9!#$&^_.+-]+\/[a-zA-Z0-9!#$&^_.+-]+$/;

const UploadSchema = new mongoose.Schema(
    {
        ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
        folderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Folder', default: null, index: true },

        originalName: {
            type: String,
            required: true,
            trim: true,
            validate: { validator: safeName, message: 'Invalid filename' },
        },

        storageKey: {
            // Relative key in your storage root, not an absolute path
            type: String,
            required: true,
            unique: true,
            index: true,
            select: false, // do not expose by default
            validate: { validator: safeStorageKey, message: 'Invalid storage key' },
        },

        size: {
            type: Number,
            required: true,
            min: [0, 'Size must be >= 0'],
            max: [MAX_FILE_SIZE, `Size exceeds limit (${MAX_FILE_SIZE} bytes)`],
        },

        mimeType: {
            type: String,
            required: true,
            validate: { validator: (v) => mimeRegex.test(v), message: 'Invalid MIME type' },
            index: true,
        },

        ext: {
            type: String,
            trim: true,
            maxlength: 16,
            default: null,
        },

        sha256: {
            type: String,
            trim: true,
            match: /^[a-f0-9]{64}$/i,
            index: true,
            select: false, // keep hashes internal by default
        },

        status: {
            type: String,
            enum: ['staging', 'active', 'quarantined'],
            default: 'active',
            index: true,
        },

        scan: {
            status: { type: String, enum: ['pending', 'clean', 'infected', 'error'], default: 'pending', index: true },
            provider: { type: String, trim: true, default: null },
            scannedAt: { type: Date, default: null },
            details: { type: String, trim: true, maxlength: 1024, select: false },
        },

        isPublic: { type: Boolean, default: false, index: true },

        // Basic ACL: users allowed to read (besides owner)
        readers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true }],

        tags: {
            type: [String],
            default: [],
            set: (arr) => Array.from(new Set((arr || []).map((t) => String(t).trim()).filter(Boolean))).slice(0, 100),
            validate: {
                validator: (arr) => (arr || []).every((t) => t.length <= 64),
                message: 'Tag too long',
            },
        },

        deletedAt: { type: Date, default: null, index: true },

        meta: {
            // Arbitrary metadata (EXIF, dimensions...). Keep small.
            type: mongoose.Schema.Types.Mixed,
            default: {},
        },
    },
    {
        timestamps: true,
        versionKey: false,
        minimize: true,
        strict: 'throw', // reject unknown fields
        toJSON: {
            transform: (_doc, ret) => {
                // Hide internals
                delete ret.storageKey;
                delete ret.sha256;
                if (ret.scan) delete ret.scan.details;
                return ret;
            },
        },
    }
);

// Unique filename per folder per owner when not deleted
UploadSchema.index(
    { ownerId: 1, folderId: 1, originalName: 1 },
    { unique: true, partialFilterExpression: { deletedAt: null } }
);

// De-dup per owner by hash (optional but helpful)
UploadSchema.index({ ownerId: 1, sha256: 1 });

// TTL purge for trashed items (MongoDB TTL index)
if (TRASH_TTL_DAYS > 0) {
    // Note: TTL index ignores docs where deletedAt is null
    UploadSchema.index(
        { deletedAt: 1 },
        { expireAfterSeconds: Math.max(60, Math.floor(TRASH_TTL_DAYS * 24 * 60 * 60)) }
    );
}

// Extra safety checks
UploadSchema.pre('validate', function (next) {
    // Ensure deletedAt is Date or null
    if (this.deletedAt !== null && !(this.deletedAt instanceof Date)) {
        return next(new Error('deletedAt must be a Date or null'));
    }
    // Ensure storageKey is relative and normalized
    if (!safeStorageKey(this.storageKey)) {
        return next(new Error('Invalid storageKey'));
    }
    next();
});

module.exports = mongoose.model('Upload', UploadSchema);