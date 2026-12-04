import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  ExternalLink,
  FileText,
  FolderOpen,
  LogOut,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import {
  deleteDriveFile,
  DriveFileItem,
  listDriveFiles,
  readDriveFileText,
  renameDriveFile,
  saveStrategyToDriveDoc,
} from '../services/googleDrive';
import { MarketingFormInputs, MarketingStrategyResult } from '../types/marketing';
import { GoogleSignInButton } from './GoogleSignInButton';

interface GoogleDrivePanelProps {
  driveUser: User | null;
  driveToken: string | null;
  isSigningIn: boolean;
  authError: string | null;
  currentInputs: MarketingFormInputs;
  currentStrategy: MarketingStrategyResult | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onImportBrief: (briefText: string, fileName: string) => void;
}

type PendingAction =
  | { type: 'delete'; file: DriveFileItem }
  | { type: 'rename'; file: DriveFileItem; nextName: string };

function formatMimeLabel(mimeType: string): string {
  if (mimeType === 'application/vnd.google-apps.document') return 'Google Doc';
  if (mimeType === 'application/vnd.google-apps.spreadsheet') return 'Google Sheet';
  if (mimeType === 'application/vnd.google-apps.presentation') return 'Google Slides';
  if (mimeType === 'application/vnd.google-apps.folder') return 'Folder';
  if (mimeType === 'application/pdf') return 'PDF';
  if (mimeType.startsWith('text/')) return 'Text File';
  return 'File';
}

function canImportAsBrief(mimeType: string): boolean {
  return (
    mimeType === 'application/vnd.google-apps.document' ||
    mimeType === 'application/vnd.google-apps.spreadsheet' ||
    mimeType.startsWith('text/') ||
    mimeType === 'application/json'
  );
}

export function GoogleDrivePanel({
  driveUser,
  driveToken,
  isSigningIn,
  authError,
  currentInputs,
  currentStrategy,
  onSignIn,
  onSignOut,
  onImportBrief,
}: GoogleDrivePanelProps) {
  const [files, setFiles] = useState<DriveFileItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [isSavingStrategy, setIsSavingStrategy] = useState(false);
  const [importingId, setImportingId] = useState<string | null>(null);
  const [panelError, setPanelError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    text: string;
    link?: string;
  } | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [isMutating, setIsMutating] = useState(false);

  const loadFiles = async (query = searchQuery) => {
    if (!driveToken) return;
    setIsLoadingFiles(true);
    setPanelError(null);
    try {
      const results = await listDriveFiles(driveToken, query);
      setFiles(results);
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Unable to load Google Drive files.');
    } finally {
      setIsLoadingFiles(false);
    }
  };

  useEffect(() => {
    if (driveToken) {
      loadFiles('');
    } else {
      setFiles([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [driveToken]);

  const handleSaveCurrentPlan = async () => {
    if (!driveToken || !currentStrategy) return;
    setIsSavingStrategy(true);
    setPanelError(null);
    setStatusMessage(null);
    try {
      const created = await saveStrategyToDriveDoc(driveToken, currentInputs, currentStrategy);
      setStatusMessage({
        text: `Saved "${created.name}" to your Google Drive as a Google Doc.`,
        link: created.webViewLink,
      });
      await loadFiles();
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Could not save plan to Google Drive.');
    } finally {
      setIsSavingStrategy(false);
    }
  };

  const handleImportClick = async (file: DriveFileItem) => {
    if (!driveToken) return;
    setImportingId(file.id);
    setPanelError(null);
    try {
      const content = await readDriveFileText(driveToken, file);
      if (!content) {
        throw new Error('The selected file appears to be empty.');
      }
      onImportBrief(content, file.name);
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Could not import file contents.');
    } finally {
      setImportingId(null);
    }
  };

  const confirmPendingAction = async () => {
    if (!driveToken || !pendingAction) return;
    setIsMutating(true);
    setPanelError(null);
    setStatusMessage(null);

    try {
      if (pendingAction.type === 'delete') {
        await deleteDriveFile(driveToken, pendingAction.file.id);
        setFiles((prev) => prev.filter((f) => f.id !== pendingAction.file.id));
        setStatusMessage({ text: `Deleted "${pendingAction.file.name}" from Google Drive.` });
      } else if (pendingAction.type === 'rename') {
        const trimmed = pendingAction.nextName.trim();
        if (!trimmed) {
          throw new Error('File name cannot be empty.');
        }
        const updated = await renameDriveFile(driveToken, pendingAction.file.id, trimmed);
        setFiles((prev) => prev.map((f) => (f.id === updated.id ? updated : f)));
        setStatusMessage({ text: `Renamed file to "${updated.name}".` });
      }
      setPendingAction(null);
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Could not complete Drive action.');
    } finally {
      setIsMutating(false);
    }
  };

  if (!driveToken || !driveUser) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-10 text-center space-y-6">
        <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-[#6366F1] flex items-center justify-center mx-auto">
          <FolderOpen className="w-6 h-6" />
        </div>
        <div className="max-w-lg mx-auto space-y-2">
          <h3 className="font-display text-xl font-bold text-[#172554]">
            Connect Google Drive to Your Marketing Workspace
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Sign in with Google to save generated marketing strategies directly as Google Docs,
            import product briefs from existing documents, and manage your campaign files.
          </p>
        </div>

        <div className="flex justify-center">
          <GoogleSignInButton onClick={onSignIn} disabled={isSigningIn} />
        </div>

        {authError && (
          <p role="alert" className="text-xs text-red-600 max-w-md mx-auto">
            {authError}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
      {/* Top Connected Account Bar */}
      <div className="px-6 py-4 bg-[#F8FAFC] border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-sm font-bold text-[#172554]">Google Drive Workspace</div>
          <div className="text-xs text-slate-500">
            Connected as {driveUser.displayName || 'Google User'} · {driveUser.email}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {currentStrategy && (
            <button
              type="button"
              disabled={isSavingStrategy}
              onClick={handleSaveCurrentPlan}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#172554] hover:bg-[#6366F1] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              {isSavingStrategy ? 'Saving to Drive...' : 'Save Current Strategy as Google Doc'}
            </button>
          )}

          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:text-[#172554] bg-white border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Disconnect
          </button>
        </div>
      </div>

      {/* Search & Refresh Controls */}
      <div className="p-6 space-y-5">
        <div className="flex flex-col sm:flex-row gap-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadFiles(searchQuery);
            }}
            className="flex-1 flex items-center gap-2"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search files in your Google Drive..."
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pl-10 pr-4 py-2 text-sm text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#6366F1] focus:bg-white"
              />
            </div>
            <button
              type="submit"
              disabled={isLoadingFiles}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#6366F1] hover:bg-[#172554] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              Search
            </button>
          </form>

          <button
            type="button"
            disabled={isLoadingFiles}
            onClick={() => loadFiles(searchQuery)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#172554] bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingFiles ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {statusMessage && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900 flex flex-wrap items-center justify-between gap-2">
            <span>{statusMessage.text}</span>
            {statusMessage.link && (
              <a
                href={statusMessage.link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-emerald-950 underline"
              >
                Open in Google Drive
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        )}

        {panelError && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800"
          >
            {panelError}
          </div>
        )}

        {/* Files Table */}
        {isLoadingFiles ? (
          <div className="space-y-3 py-4 animate-pulse">
            <div className="h-10 bg-slate-100 rounded-lg" />
            <div className="h-10 bg-slate-100 rounded-lg" />
            <div className="h-10 bg-slate-100 rounded-lg" />
          </div>
        ) : files.length === 0 ? (
          <div className="text-center py-12 border border-dashed border-slate-200 rounded-xl space-y-2">
            <FileText className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-medium text-[#172554]">No files matched your query</p>
            <p className="text-xs text-slate-500">
              Generate a marketing strategy to save your first Google Doc, or clear the search filter.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-2.5 pr-4">File Name</th>
                  <th className="py-2.5 px-3">Type</th>
                  <th className="py-2.5 px-3">Last Modified</th>
                  <th className="py-2.5 pl-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 text-sm">
                {files.map((file) => (
                  <tr key={file.id} className="hover:bg-[#F8FAFC]/80">
                    <td className="py-3 pr-4 font-medium text-[#172554] max-w-xs truncate">
                      {file.name}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-600 whitespace-nowrap">
                      {formatMimeLabel(file.mimeType)}
                    </td>
                    <td className="py-3 px-3 font-mono text-xs text-slate-500 whitespace-nowrap tabular-nums">
                      {file.modifiedTime
                        ? new Date(file.modifiedTime).toLocaleDateString()
                        : '—'}
                    </td>
                    <td className="py-3 pl-3">
                      <div className="flex items-center justify-end gap-2">
                        {canImportAsBrief(file.mimeType) && (
                          <button
                            type="button"
                            disabled={importingId === file.id}
                            onClick={() => handleImportClick(file)}
                            className="px-2.5 py-1.5 text-xs font-semibold text-[#6366F1] hover:text-white hover:bg-[#6366F1] border border-indigo-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
                          >
                            {importingId === file.id ? 'Importing...' : 'Use as Brief'}
                          </button>
                        )}
                        {file.webViewLink && (
                          <a
                            href={file.webViewLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open ${file.name} in Google Drive`}
                            className="p-1.5 text-slate-500 hover:text-[#172554] rounded-lg hover:bg-slate-100"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}
                        <button
                          type="button"
                          aria-label={`Rename ${file.name}`}
                          onClick={() =>
                            setPendingAction({ type: 'rename', file, nextName: file.name })
                          }
                          className="p-1.5 text-slate-500 hover:text-[#172554] rounded-lg hover:bg-slate-100 cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${file.name}`}
                          onClick={() => setPendingAction({ type: 'delete', file })}
                          className="p-1.5 text-slate-500 hover:text-red-600 rounded-lg hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Explicit Confirmation Modal for Mutating / Destructive Drive Actions */}
      {pendingAction && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  pendingAction.type === 'delete'
                    ? 'bg-red-50 text-red-600'
                    : 'bg-indigo-50 text-[#6366F1]'
                }`}
              >
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h4 className="font-display text-lg font-bold text-[#172554]">
                  {pendingAction.type === 'delete'
                    ? 'Delete file from Google Drive?'
                    : 'Rename file in Google Drive?'}
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {pendingAction.type === 'delete'
                    ? `This will permanently delete "${pendingAction.file.name}" from your Google Drive. This action cannot be undone.`
                    : `Update the name of "${pendingAction.file.name}" in your Google Drive.`}
                </p>
              </div>
            </div>

            {pendingAction.type === 'rename' && (
              <div className="space-y-1.5">
                <label htmlFor="drive-rename-input" className="block text-xs font-semibold text-[#172554]">
                  New File Name
                </label>
                <input
                  id="drive-rename-input"
                  type="text"
                  value={pendingAction.nextName}
                  onChange={(e) =>
                    setPendingAction({ ...pendingAction, nextName: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2 text-sm text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#6366F1] focus:bg-white"
                />
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={isMutating}
                onClick={() => setPendingAction(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-[#172554] bg-white border border-slate-200 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isMutating}
                onClick={confirmPendingAction}
                className={`px-4 py-2 text-xs font-semibold text-white rounded-lg cursor-pointer disabled:opacity-50 ${
                  pendingAction.type === 'delete'
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-[#172554] hover:bg-[#6366F1]'
                }`}
              >
                {isMutating
                  ? 'Working...'
                  : pendingAction.type === 'delete'
                  ? 'Confirm Delete'
                  : 'Confirm Rename'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
