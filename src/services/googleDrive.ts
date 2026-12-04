import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { MarketingFormInputs, MarketingStrategyResult } from '../types/marketing';

export const SCOPES = [
  'https://www.googleapis.com/auth/drive',
  'https://www.googleapis.com/auth/drive.activity',
  'https://www.googleapis.com/auth/drive.activity.readonly',
  'https://www.googleapis.com/auth/drive.appdata',
  'https://www.googleapis.com/auth/drive.apps.readonly',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.install',
  'https://www.googleapis.com/auth/drive.meet.readonly',
  'https://www.googleapis.com/auth/drive.metadata',
  'https://www.googleapis.com/auth/drive.metadata.readonly',
  'https://www.googleapis.com/auth/drive.photos.readonly',
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/drive.scripts',
];

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
SCOPES.forEach((scope) => provider.addScope(scope));

let isSigningIn = false;
let cachedAccessToken: string | null = null;

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthFailure?.();
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure?.();
    }
  });
};

export const googleSignIn = async (): Promise<{ user: User; accessToken: string }> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Could not obtain Google Drive access token.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = async (): Promise<string | null> => {
  return cachedAccessToken;
};

export const logout = async () => {
  await auth.signOut();
  cachedAccessToken = null;
};

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  size?: string;
  webViewLink?: string;
}

export async function listDriveFiles(
  accessToken: string,
  searchQuery = ''
): Promise<DriveFileItem[]> {
  const filters = ['trashed = false'];
  if (searchQuery.trim()) {
    const escaped = searchQuery.trim().replace(/'/g, "\\'");
    filters.push(`name contains '${escaped}'`);
  }

  const params = new URLSearchParams({
    pageSize: '20',
    orderBy: 'modifiedTime desc',
    q: filters.join(' and '),
    fields: 'files(id,name,mimeType,modifiedTime,size,webViewLink)',
  });

  const res = await fetch(`https://www.googleapis.com/drive/v3/files?${params.toString()}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData?.error?.message || `Google Drive request failed (${res.status}).`);
  }

  const data = await res.json();
  return Array.isArray(data.files) ? data.files : [];
}

export async function readDriveFileText(
  accessToken: string,
  file: DriveFileItem
): Promise<string> {
  let url = '';
  if (file.mimeType === 'application/vnd.google-apps.document') {
    url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}/export?mimeType=text/plain`;
  } else if (file.mimeType === 'application/vnd.google-apps.spreadsheet') {
    url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}/export?mimeType=text/csv`;
  } else {
    url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}?alt=media`;
  }

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    throw new Error('Could not read text from the selected Google Drive file.');
  }

  const text = await res.text();
  return text.slice(0, 2500).trim();
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function buildStrategyHtml(inputs: MarketingFormInputs, strategy: MarketingStrategyResult): string {
  const dayRows = strategy.sevenDayPlan
    .map(
      (r) => `
      <tr>
        <td><b>${escapeHtml(r.day)}</b></td>
        <td>${escapeHtml(r.theme)}</td>
        <td>${escapeHtml(r.platform)}</td>
        <td>${escapeHtml(r.contentIdea)}</td>
        <td>${escapeHtml(r.caption)}</td>
        <td>${escapeHtml(r.hashtags.join(' '))}</td>
        <td>${escapeHtml(r.goalKpi)}</td>
      </tr>`
    )
    .join('');

  return `
    <html>
      <body style="font-family: Arial, sans-serif; color: #1E293B;">
        <h1>${escapeHtml(inputs.businessName || 'Business')} — Marketing Strategy</h1>
        <p><b>Type:</b> ${escapeHtml(inputs.businessType)} | <b>Location:</b> ${escapeHtml(inputs.businessLocation)} | <b>Budget:</b> INR ${inputs.budgetAmount.toLocaleString('en-IN')} | <b>Time:</b> ${escapeHtml(inputs.availableTime)}</p>
        <p><b>Goals:</b> ${escapeHtml(inputs.goals.join(', '))}</p>

        <h2>1. Business Analysis</h2>
        <p>${escapeHtml(strategy.businessAnalysis.overview)}</p>
        <ul>${strategy.businessAnalysis.keySellingPoints.map((p) => `<li>${escapeHtml(p)}</li>`).join('')}</ul>
        <h3>Opportunities</h3>
        <ul>${strategy.businessAnalysis.opportunities.map((o) => `<li>${escapeHtml(o)}</li>`).join('')}</ul>

        <h2>2. Audience Targeting</h2>
        ${strategy.audienceTargeting
          .map(
            (seg, idx) =>
              `<p><b>${idx + 1}. ${escapeHtml(seg.segmentName)}</b> (${escapeHtml(seg.ageRange)} · Best on ${escapeHtml(seg.bestPlatform)})<br/>Interests: ${escapeHtml(seg.interests.join(', '))}<br/>Motivation: ${escapeHtml(seg.buyingMotivation)}</p>`
          )
          .join('')}

        <h2>3. Marketing Strategy</h2>
        <p><b>Platforms:</b> ${escapeHtml(strategy.marketingStrategy.recommendedPlatforms.join(', '))}</p>
        <p><b>Content Strategy:</b> ${escapeHtml(strategy.marketingStrategy.contentStrategy)}</p>
        <p><b>Customer Acquisition:</b> ${escapeHtml(strategy.marketingStrategy.customerAcquisitionStrategy)}</p>
        <ul>${strategy.marketingStrategy.promotionalIdeas.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ul>

        <h2>4. 7-Day Marketing Plan</h2>
        <table border="1" cellpadding="6" cellspacing="0" style="border-collapse: collapse; width: 100%;">
          <thead>
            <tr>
              <th>Day</th><th>Theme</th><th>Platform</th><th>Content Idea</th><th>Caption</th><th>Hashtags</th><th>Goal / KPI</th>
            </tr>
          </thead>
          <tbody>${dayRows}</tbody>
        </table>

        <h2>5. Budget Allocation</h2>
        <ul>${strategy.budgetAllocation
          .map(
            (b) =>
              `<li><b>${escapeHtml(b.category)}</b>: ${b.percentage}% (INR ${b.amountInr.toLocaleString('en-IN')}) — ${escapeHtml(b.rationale)}</li>`
          )
          .join('')}</ul>

        <h2>6. Daily Action Plan (${escapeHtml(strategy.dailyActionPlan.timeCommitment)})</h2>
        <ul>${strategy.dailyActionPlan.schedule
          .map((s) => `<li><b>${escapeHtml(s.timeSlot)}</b>: ${escapeHtml(s.task)} (${escapeHtml(s.impact)})</li>`)
          .join('')}</ul>

        <h2>7. Performance Tracking &amp; KPIs</h2>
        <ul>${strategy.performanceTracking
          .map(
            (k) =>
              `<li><b>${escapeHtml(k.metric)}</b>: ${escapeHtml(k.target)} (${escapeHtml(k.timeframe)}) — ${escapeHtml(k.measurementMethod)}</li>`
          )
          .join('')}</ul>

        <h2>8. Additional Recommendations</h2>
        <ul>${strategy.additionalRecommendations
          .map((r) => `<li><b>${escapeHtml(r.title)}</b>: ${escapeHtml(r.tip)}</li>`)
          .join('')}</ul>
      </body>
    </html>
  `;
}

export async function saveStrategyToDriveDoc(
  accessToken: string,
  inputs: MarketingFormInputs,
  strategy: MarketingStrategyResult
): Promise<DriveFileItem> {
  const title = `${inputs.businessName.trim() || 'MarketMate'} - Marketing Strategy (${new Date().toISOString().slice(0, 10)})`;
  const metadata = {
    name: title,
    mimeType: 'application/vnd.google-apps.document',
  };
  const htmlBody = buildStrategyHtml(inputs, strategy);

  const boundary = 'marketmate_drive_boundary_987654321';
  const multipartBody =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: text/html; charset=UTF-8\r\n\r\n` +
    `${htmlBody}\r\n` +
    `--${boundary}--`;

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,modifiedTime,webViewLink',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: multipartBody,
    }
  );

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData?.error?.message || 'Failed to save strategy to Google Drive.');
  }

  return res.json();
}

export async function renameDriveFile(
  accessToken: string,
  fileId: string,
  newName: string
): Promise<DriveFileItem> {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?fields=id,name,mimeType,modifiedTime,webViewLink`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: newName }),
    }
  );

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData?.error?.message || 'Failed to rename Google Drive file.');
  }

  return res.json();
}

export async function deleteDriveFile(accessToken: string, fileId: string): Promise<void> {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`,
    {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData?.error?.message || 'Failed to delete Google Drive file.');
  }
}
