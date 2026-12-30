import { Injectable, UnauthorizedException } from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';

export interface StoredFileResult {
  storageKey: string;
  sizeBytes: number;
  provider: 'supabase-storage' | 'local-private-vault';
}

export interface SignedUrlResult {
  url: string;
  expiresAt: string;
  provider: 'supabase-storage' | 'local-private-vault';
}

@Injectable()
export class PrivateStorageService {
  private readonly vaultRoot = join(process.cwd(), '.private-vault');
  private readonly secret = process.env.DOCUMENT_SIGNING_SECRET || 'leaveflow-dev-signing-secret-change-in-prod';

  get isSupabaseConfigured(): boolean {
    return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
  }

  private sanitizeKey(raw: string): string {
    const cleaned = normalize(raw).replace(/^(\.\.(\/|\\|$))+/, '').replace(/\\/g, '/');
    return cleaned.replace(/[^a-zA-Z0-9._\-\/]/g, '_');
  }

  async saveDocument(params: {
    organizationId: string;
    applicationId: string;
    fileName: string;
    contentBase64: string;
    mimeType: string;
  }): Promise<StoredFileResult> {
    const safeName = params.fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storageKey = this.sanitizeKey(`${params.organizationId}/${params.applicationId}/${Date.now()}_${safeName}`);
    const buffer = Buffer.from(params.contentBase64, 'base64');

    if (this.isSupabaseConfigured) {
      const bucket = process.env.SUPABASE_STORAGE_BUCKET || 'leaveflow-documents';
      const uploadUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/${bucket}/${storageKey}`;
      const res = await fetch(uploadUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
          'Content-Type': params.mimeType || 'application/octet-stream',
          'x-upsert': 'true',
        },
        body: buffer,
      });
      if (!res.ok) {
        throw new Error(`Supabase Storage upload failed (${res.status}).`);
      }
      return { storageKey, sizeBytes: buffer.length, provider: 'supabase-storage' };
    }

    const fullPath = join(this.vaultRoot, storageKey);
    mkdirSync(dirname(fullPath), { recursive: true });
    writeFileSync(fullPath, buffer);
    return { storageKey, sizeBytes: buffer.length, provider: 'local-private-vault' };
  }

  createSignedDownloadUrl(storageKey: string, ttlSeconds = 300): SignedUrlResult {
    const expiresEpoch = Math.floor(Date.now() / 1000) + ttlSeconds;
    const expiresAt = new Date(expiresEpoch * 1000).toISOString();
    const sig = this.sign(storageKey, expiresEpoch);
    const base = process.env.API_PUBLIC_URL || `http://localhost:${process.env.PORT || 4000}`;
    return {
      url: `${base}/api/v1/documents/download?key=${encodeURIComponent(storageKey)}&exp=${expiresEpoch}&sig=${sig}`,
      expiresAt,
      provider: this.isSupabaseConfigured ? 'supabase-storage' : 'local-private-vault',
    };
  }

  verifyAndReadLocal(storageKey: string, expRaw: string, sig: string): Buffer {
    const exp = Number(expRaw);
    if (!Number.isFinite(exp) || Math.floor(Date.now() / 1000) > exp) {
      throw new UnauthorizedException('Signed document link has expired.');
    }
    const expected = this.sign(storageKey, exp);
    const a = Buffer.from(sig || '');
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      throw new UnauthorizedException('Invalid document signature.');
    }
    const safe = this.sanitizeKey(storageKey);
    const fullPath = join(this.vaultRoot, safe);
    if (!existsSync(fullPath)) {
      throw new UnauthorizedException('Document not found in private vault.');
    }
    return readFileSync(fullPath);
  }

  private sign(storageKey: string, expiresEpoch: number): string {
    return createHmac('sha256', this.secret)
      .update(`${storageKey}:${expiresEpoch}`)
      .digest('hex');
  }
}
