import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, {type Request, type Response} from 'express';

interface RawPlatformEntry {
  id: string;
  title: string;
  logo: string;
  link: string;
  category: string;
  type: string;
  apk?: string;
  gate?: string;
}

interface WebServerItem {
  id: string;
  rawTitle: string;
  displayTitle: string;
  serverTag: string | null;
  logo: string;
  link: string;
  category: string;
}

interface WebPlatformGroup {
  groupKey: string;
  name: string;
  logo: string;
  categories: string[];
  servers: WebServerItem[];
}

interface ClaimRecord {
  claimId: string;
  groupKey: string;
  groupName: string;
  deviceId: string;
  createdAt: number;
  expiresAt: number;
  keyIssued: boolean;
  redeemed: boolean;
  pendingPlainCode?: string;
}

interface IssuedKeyRecord {
  codeHash: string;
  groupKey: string;
  groupName: string;
  deviceId: string;
  used: boolean;
  createdAt: number;
  usedAt?: number;
}

interface PersistedStore {
  claims: Record<string, ClaimRecord>;
  keys: Record<string, IssuedKeyRecord>;
  deviceUnlocks: Record<string, string[]>;
}

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const STORE_PATH = path.resolve('/tmp', 'study-ram-hub-keys-v1.json');
const RAW_PLATFORMS_PATH = path.resolve(process.cwd(), 'src', 'data', 'rawPlatforms.json');

const CODE_ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyz';
const CLAIM_TTL_MS = 45 * 60 * 1000;
const DEVICE_ID_REGEX = /^[a-zA-Z0-9_-]{12,64}$/;
const CLAIM_ID_REGEX = /^[a-f0-9]{16,64}$/;
const CODE_REGEX = /^[a-z0-9]{10,24}$/;

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function loadWebPlatformGroups(): {
  groups: WebPlatformGroup[];
  groupMap: Map<string, WebPlatformGroup>;
} {
  const rawContent = fs.readFileSync(RAW_PLATFORMS_PATH, 'utf8');
  const rawEntries = JSON.parse(rawContent) as RawPlatformEntry[];

  // Keep only working Web Portals (exclude APKs, bots, and empty links)
  const webEntries = rawEntries.filter((entry) => {
    const type = (entry.type ?? '').trim().toLowerCase();
    const link = (entry.link ?? '').trim();
    return (type === 'web' || type === 'p') && Boolean(link) && isSafeHttpUrl(link);
  });

  const groupCounts = new Map<string, number>();
  for (const item of webEntries) {
    const key = item.title.trim().toLowerCase();
    groupCounts.set(key, (groupCounts.get(key) ?? 0) + 1);
  }

  const runningIndex = new Map<string, number>();
  const buckets = new Map<string, WebPlatformGroup>();

  for (const item of webEntries) {
    const cleanTitle = item.title.trim();
    const key = cleanTitle.toLowerCase();
    const total = groupCounts.get(key) ?? 1;

    let serverTag: string | null = null;
    let displayTitle = cleanTitle;
    if (total > 1) {
      const idx = (runningIndex.get(key) ?? 0) + 1;
      runningIndex.set(key, idx);
      serverTag = `S${idx}`;
      displayTitle = `${cleanTitle} ${serverTag}`;
    }

    const serverItem: WebServerItem = {
      id: item.id,
      rawTitle: cleanTitle,
      displayTitle,
      serverTag,
      logo: (item.logo ?? '').trim(),
      link: item.link.trim(),
      category: (item.category ?? 'General').trim(),
    };

    const existing = buckets.get(key);
    if (!existing) {
      buckets.set(key, {
        groupKey: key,
        name: cleanTitle,
        logo: serverItem.logo,
        categories: [serverItem.category],
        servers: [serverItem],
      });
    } else {
      existing.servers.push(serverItem);
      if (!existing.categories.includes(serverItem.category)) {
        existing.categories.push(serverItem.category);
      }
      if (!existing.logo && serverItem.logo) {
        existing.logo = serverItem.logo;
      }
    }
  }

  // Put multi-server popular platforms first, keeping original relative order for ties
  const groups = Array.from(buckets.values()).sort(
    (a, b) => b.servers.length - a.servers.length
  );

  const groupMap = new Map<string, WebPlatformGroup>();
  for (const g of groups) {
    groupMap.set(g.groupKey, g);
  }

  return {groups, groupMap};
}

const {groups: WEB_GROUPS, groupMap: WEB_GROUP_MAP} = loadWebPlatformGroups();

function loadStore(): PersistedStore {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8')) as Partial<PersistedStore>;
      return {
        claims: parsed.claims ?? {},
        keys: parsed.keys ?? {},
        deviceUnlocks: parsed.deviceUnlocks ?? {},
      };
    }
  } catch {
    // Fall back to empty store
  }
  return {claims: {}, keys: {}, deviceUnlocks: {}};
}

const store: PersistedStore = loadStore();

function saveStore() {
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(store), 'utf8');
  } catch {
    // Ignore transient persistence write issues
  }
}

function pruneExpiredClaims() {
  const now = Date.now();
  let changed = false;
  for (const [id, claim] of Object.entries(store.claims)) {
    if (claim.expiresAt < now && claim.redeemed) {
      delete store.claims[id];
      changed = true;
    }
  }
  if (changed) saveStore();
}

function hashCode(code: string): string {
  return crypto.createHash('sha256').update(code).digest('hex');
}

function generateOneTimeCode(length = 15): string {
  let out = '';
  for (let i = 0; i < length; i += 1) {
    const idx = crypto.randomInt(0, CODE_ALPHABET.length);
    out += CODE_ALPHABET[idx];
  }
  return out;
}

function getDeviceIdFromRequest(req: Request): string | null {
  const headerVal = req.header('x-device-id');
  const bodyVal = typeof req.body?.deviceId === 'string' ? req.body.deviceId : undefined;
  const queryVal = typeof req.query?.deviceId === 'string' ? req.query.deviceId : undefined;
  const candidate = (headerVal || bodyVal || queryVal || '').trim();
  if (!DEVICE_ID_REGEX.test(candidate)) return null;
  return candidate;
}

function resolvePublicBaseUrl(req: Request): string {
  const envUrl = process.env.APP_URL?.trim();
  if (envUrl && envUrl !== 'MY_APP_URL' && isSafeHttpUrl(envUrl)) {
    return envUrl.replace(/\/+$/, '');
  }
  const forwardedProto = req.header('x-forwarded-proto')?.split(',')[0]?.trim();
  const forwardedHost = req.header('x-forwarded-host')?.split(',')[0]?.trim();
  const proto = forwardedProto === 'http' || forwardedProto === 'https' ? forwardedProto : req.protocol;
  const host = (forwardedHost || req.get('host') || `localhost:${PORT}`).replace(/[^a-zA-Z0-9.:-]/g, '');
  return `${proto}://${host}`;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({limit: '32kb'}));

  // Return grouped web portals; links are withheld until the device unlocks that group
  app.get('/api/platforms', (req: Request, res: Response) => {
    const deviceId = getDeviceIdFromRequest(req);
    const unlockedList = deviceId ? (store.deviceUnlocks[deviceId] ?? []) : [];
    const unlockedSet = new Set(unlockedList);

    const payload = WEB_GROUPS.map((group) => {
      const isUnlocked = unlockedSet.has(group.groupKey);
      return {
        groupKey: group.groupKey,
        name: group.name,
        logo: group.logo,
        categories: group.categories,
        serverCount: group.servers.length,
        unlocked: isUnlocked,
        servers: group.servers.map((srv) => ({
          id: srv.id,
          displayTitle: srv.displayTitle,
          serverTag: srv.serverTag,
          logo: srv.logo,
          category: srv.category,
          link: isUnlocked ? srv.link : null,
        })),
      };
    });

    res.json({
      totalServers: WEB_GROUPS.reduce((sum, g) => sum + g.servers.length, 0),
      totalGroups: WEB_GROUPS.length,
      unlockedCount: unlockedSet.size,
      groups: payload,
    });
  });

  // Step 1: Create a device-bound ShrinkMe.io short link for a specific web platform group
  app.post('/api/key/create-link', async (req: Request, res: Response) => {
    pruneExpiredClaims();

    const deviceId = getDeviceIdFromRequest(req);
    if (!deviceId) {
      res.status(400).json({error: 'Invalid device session. Refresh the page and try again.'});
      return;
    }

    const groupKey = typeof req.body?.groupKey === 'string' ? req.body.groupKey.trim().toLowerCase() : '';
    const group = WEB_GROUP_MAP.get(groupKey);
    if (!group) {
      res.status(404).json({error: 'Selected web platform was not found.'});
      return;
    }

    const apiToken = (process.env.SHRINKME_API_TOKEN ?? '').trim();
    if (!apiToken || apiToken === 'MY_SHRINKME_API_TOKEN') {
      res.status(503).json({
        error: 'ShrinkMe API token is not configured yet. Add SHRINKME_API_TOKEN in Settings -> Secrets.',
        needsSecret: true,
      });
      return;
    }

    const claimId = crypto.randomBytes(12).toString('hex');
    const now = Date.now();
    const baseUrl = resolvePublicBaseUrl(req);
    const destinationUrl = `${baseUrl}/?claim=${claimId}`;

    const shrinkEndpoint = new URL('https://shrinkme.io/api');
    shrinkEndpoint.searchParams.set('api', apiToken);
    shrinkEndpoint.searchParams.set('url', destinationUrl);
    shrinkEndpoint.searchParams.set('format', 'json');

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);

    try {
      const apiRes = await fetch(shrinkEndpoint.toString(), {
        method: 'GET',
        signal: controller.signal,
        headers: {Accept: 'application/json'},
      });

      const rawText = await apiRes.text();
      let parsed: {status?: string; shortenedUrl?: string; message?: string | string[]} = {};
      try {
        parsed = JSON.parse(rawText) as typeof parsed;
      } catch {
        if (isSafeHttpUrl(rawText.trim())) {
          parsed = {status: 'success', shortenedUrl: rawText.trim()};
        }
      }

      const shortUrl = (parsed.shortenedUrl ?? '').trim();
      if (!apiRes.ok || parsed.status !== 'success' || !isSafeHttpUrl(shortUrl)) {
        const msg = Array.isArray(parsed.message)
          ? parsed.message.join(', ')
          : parsed.message || 'ShrinkMe.io could not shorten this link. Please try again.';
        res.status(502).json({error: msg});
        return;
      }

      store.claims[claimId] = {
        claimId,
        groupKey: group.groupKey,
        groupName: group.name,
        deviceId,
        createdAt: now,
        expiresAt: now + CLAIM_TTL_MS,
        keyIssued: false,
        redeemed: false,
      };
      saveStore();

      res.json({
        shortUrl,
        groupKey: group.groupKey,
        groupName: group.name,
        serverCount: group.servers.length,
        expiresAt: now + CLAIM_TTL_MS,
      });
    } catch {
      res.status(502).json({error: 'Could not reach ShrinkMe.io right now. Please try again.'});
    } finally {
      clearTimeout(timeout);
    }
  });

  // Step 2: Claim the one-time device-bound access code after returning from ShrinkMe.io
  app.post('/api/key/claim', (req: Request, res: Response) => {
    const deviceId = getDeviceIdFromRequest(req);
    if (!deviceId) {
      res.status(400).json({error: 'Invalid device identifier.'});
      return;
    }

    const claimId = typeof req.body?.claimId === 'string' ? req.body.claimId.trim().toLowerCase() : '';
    if (!CLAIM_ID_REGEX.test(claimId)) {
      res.status(400).json({error: 'Invalid key link token.'});
      return;
    }

    const claim = store.claims[claimId];
    if (!claim) {
      res.status(404).json({error: 'This key link was not found or has expired.'});
      return;
    }

    if (Date.now() > claim.expiresAt) {
      res.status(410).json({error: 'This key link has expired. Please generate a fresh link.'});
      return;
    }

    if (claim.deviceId !== deviceId) {
      res.status(403).json({
        error: 'Device mismatch! This key link is locked to the device that created it.',
      });
      return;
    }

    if (claim.redeemed) {
      res.status(409).json({
        error: 'This one-time key has already been used. Generate a new link for another unlock.',
      });
      return;
    }

    if (claim.keyIssued && claim.pendingPlainCode) {
      res.json({
        code: claim.pendingPlainCode,
        groupKey: claim.groupKey,
        groupName: claim.groupName,
      });
      return;
    }

    // Mint a fresh 15-character code (e.g., 72hw71kqjhenbwb) bound strictly to this device & platform group
    const plainCode = generateOneTimeCode(15);
    const codeHash = hashCode(plainCode);

    store.keys[codeHash] = {
      codeHash,
      groupKey: claim.groupKey,
      groupName: claim.groupName,
      deviceId,
      used: false,
      createdAt: Date.now(),
    };

    claim.keyIssued = true;
    claim.pendingPlainCode = plainCode;
    saveStore();

    res.json({
      code: plainCode,
      groupKey: claim.groupKey,
      groupName: claim.groupName,
    });
  });

  // Step 3: Redeem the one-time code to unlock all S1..Sn servers for that platform on this device
  app.post('/api/key/redeem', (req: Request, res: Response) => {
    const deviceId = getDeviceIdFromRequest(req);
    if (!deviceId) {
      res.status(400).json({error: 'Invalid device identifier.'});
      return;
    }

    const rawCode = typeof req.body?.code === 'string' ? req.body.code.trim().toLowerCase() : '';
    if (!CODE_REGEX.test(rawCode)) {
      res.status(400).json({error: 'Please enter a valid access key code (e.g. 72hw71kqjhenbwb).'});
      return;
    }

    const requestedGroupKey =
      typeof req.body?.groupKey === 'string' ? req.body.groupKey.trim().toLowerCase() : '';

    const codeHash = hashCode(rawCode);
    const keyRecord = store.keys[codeHash];

    if (!keyRecord) {
      res.status(400).json({error: 'Invalid access key. Generate a key via ShrinkMe first.'});
      return;
    }

    if (keyRecord.used) {
      res.status(409).json({
        error: 'This key has already been used once. Generate a new link for a new key.',
      });
      return;
    }

    if (keyRecord.deviceId !== deviceId) {
      res.status(403).json({
        error: 'This key belongs to another device and cannot be used here.',
      });
      return;
    }

    if (requestedGroupKey && keyRecord.groupKey !== requestedGroupKey) {
      const targetGroup = WEB_GROUP_MAP.get(requestedGroupKey);
      res.status(400).json({
        error: `This key is for "${keyRecord.groupName}", not "${targetGroup?.name ?? requestedGroupKey}". Use it on ${keyRecord.groupName} or in the "Enter Key" box.`,
      });
      return;
    }

    // Burn key permanently (one-time use) and unlock all S servers of that web platform
    keyRecord.used = true;
    keyRecord.usedAt = Date.now();

    for (const claim of Object.values(store.claims)) {
      if (claim.pendingPlainCode === rawCode && claim.deviceId === deviceId) {
        claim.redeemed = true;
        delete claim.pendingPlainCode;
      }
    }

    const currentUnlocks = new Set(store.deviceUnlocks[deviceId] ?? []);
    currentUnlocks.add(keyRecord.groupKey);
    store.deviceUnlocks[deviceId] = Array.from(currentUnlocks);
    saveStore();

    const unlockedGroup = WEB_GROUP_MAP.get(keyRecord.groupKey);
    res.json({
      unlockedGroupKey: keyRecord.groupKey,
      unlockedGroupName: keyRecord.groupName,
      serverCount: unlockedGroup?.servers.length ?? 1,
      unlockedGroups: store.deviceUnlocks[deviceId],
    });
  });

  if (!IS_PROD) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const indexPath = path.resolve(distDir, 'index.html');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(indexPath);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Study Ram Hub running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Study Ram Hub server:', err);
  process.exit(1);
});
