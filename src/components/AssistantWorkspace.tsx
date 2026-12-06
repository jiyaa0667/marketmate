import { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  FolderOpen,
  MessageSquare,
  Pencil,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { buildDemoStrategy } from '../data/demoStrategy';
import {
  googleSignIn,
  initAuth,
  logout,
  saveStrategyToDriveDoc,
} from '../services/googleDrive';
import {
  ChatMessage,
  MarketingFormInputs,
  MarketingStrategyResult,
} from '../types/marketing';
import { postJson } from '../utils/apiClient';
import {
  clearWorkspaceState,
  EMPTY_PROFILE_INPUTS,
  loadWorkspaceState,
  saveWorkspaceState,
} from '../utils/workspaceStorage';
import { BusinessProfileForm } from './BusinessProfileForm';
import { GoogleDrivePanel } from './GoogleDrivePanel';
import { MarketingChat } from './MarketingChat';
import { StrategyResults } from './StrategyResults';

export type WorkspaceTab = 'builder' | 'profile' | 'chat' | 'drive';

interface AssistantWorkspaceProps {
  activeTab: WorkspaceTab;
  onTabChange: (tab: WorkspaceTab) => void;
  queuedChatPrompt: string | null;
  onConsumeQueuedPrompt: () => void;
}

export function AssistantWorkspace({
  activeTab,
  onTabChange,
  queuedChatPrompt,
  onConsumeQueuedPrompt,
}: AssistantWorkspaceProps) {
  const initialStateRef = useRef(loadWorkspaceState());

  const [hasSavedProfile, setHasSavedProfile] = useState<boolean>(
    initialStateRef.current.hasSavedProfile
  );
  const [inputs, setInputs] = useState<MarketingFormInputs>(initialStateRef.current.profile);
  const [profileUpdatedAt, setProfileUpdatedAt] = useState<string | null>(
    initialStateRef.current.profileUpdatedAt
  );
  const [strategy, setStrategy] = useState<MarketingStrategyResult | null>(
    initialStateRef.current.strategy
  );
  const [strategySource, setStrategySource] = useState<'live-ai' | 'demo'>(
    initialStateRef.current.strategySource
  );
  const [strategyUpdatedAt, setStrategyUpdatedAt] = useState<string | null>(
    initialStateRef.current.strategyUpdatedAt
  );
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(
    initialStateRef.current.chatMessages
  );

  const [isGenerating, setIsGenerating] = useState(false);
  const [isRefining, setIsRefining] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [refineError, setRefineError] = useState<string | null>(null);
  const [demoMode, setDemoMode] = useState(false);
  const [profileNotice, setProfileNotice] = useState<string | null>(null);

  const [driveUser, setDriveUser] = useState<User | null>(null);
  const [driveToken, setDriveToken] = useState<string | null>(null);
  const [isSigningInDrive, setIsSigningInDrive] = useState(false);
  const [driveAuthError, setDriveAuthError] = useState<string | null>(null);
  const [isSavingDrive, setIsSavingDrive] = useState(false);
  const [driveSavedLink, setDriveSavedLink] = useState<string | null>(null);
  const [driveSaveError, setDriveSaveError] = useState<string | null>(null);
  const [importedBriefName, setImportedBriefName] = useState<string | null>(null);

  const resultsRef = useRef<HTMLDivElement | null>(null);
  const audienceRef = useRef<HTMLDivElement | null>(null);

  // Automatically persist workspace profile, strategy, and chat across visits
  useEffect(() => {
    saveWorkspaceState({
      hasSavedProfile,
      profile: inputs,
      profileUpdatedAt,
      strategy,
      strategySource,
      strategyUpdatedAt,
      chatMessages,
    });
  }, [
    hasSavedProfile,
    inputs,
    profileUpdatedAt,
    strategy,
    strategySource,
    strategyUpdatedAt,
    chatMessages,
  ]);

  useEffect(() => {
    const unsubscribe = initAuth(
      (user, token) => {
        setDriveUser(user);
        setDriveToken(token);
      },
      () => {
        setDriveUser(null);
        setDriveToken(null);
      }
    );
    return () => unsubscribe();
  }, []);

  const handleDriveSignIn = async (): Promise<string | null> => {
    setIsSigningInDrive(true);
    setDriveAuthError(null);
    try {
      const result = await googleSignIn();
      setDriveUser(result.user);
      setDriveToken(result.accessToken);
      return result.accessToken;
    } catch (err) {
      setDriveAuthError(
        err instanceof Error ? err.message : 'Google Sign-In was cancelled or failed.'
      );
      return null;
    } finally {
      setIsSigningInDrive(false);
    }
  };

  const handleDriveSignOut = async () => {
    await logout();
    setDriveUser(null);
    setDriveToken(null);
    setDriveSavedLink(null);
  };

  const handleSaveStrategyToDrive = async () => {
    if (!strategy) return;
    setDriveSaveError(null);
    setDriveSavedLink(null);

    let token = driveToken;
    if (!token) {
      token = await handleDriveSignIn();
      if (!token) {
        setDriveSaveError('Please sign in with Google to save your strategy to Google Drive.');
        return;
      }
    }

    setIsSavingDrive(true);
    try {
      const created = await saveStrategyToDriveDoc(token, inputs, strategy);
      setDriveSavedLink(created.webViewLink || null);
    } catch (err) {
      setDriveSaveError(
        err instanceof Error ? err.message : 'Failed to save strategy to Google Drive.'
      );
    } finally {
      setIsSavingDrive(false);
    }
  };

  const generateStrategy = async (forceDemo = false, switchToStrategyTab = false) => {
    setApiError(null);
    setRefineError(null);
    setProfileNotice(null);
    setIsGenerating(true);

    const now = new Date().toISOString();
    setHasSavedProfile(true);
    setProfileUpdatedAt(now);

    if (forceDemo || demoMode) {
      setTimeout(() => {
        setStrategy(buildDemoStrategy(inputs));
        setStrategySource('demo');
        setStrategyUpdatedAt(new Date().toISOString());
        setDemoMode(true);
        setIsGenerating(false);
        if (switchToStrategyTab) onTabChange('builder');
        setTimeout(() => {
          resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 80);
      }, 450);
      return;
    }

    try {
      const data = await postJson<{ strategy: MarketingStrategyResult }>(
        '/api/strategy/generate',
        { inputs }
      );

      setStrategy(data.strategy);
      setStrategySource('live-ai');
      setStrategyUpdatedAt(new Date().toISOString());
      if (switchToStrategyTab) onTabChange('builder');
      setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    } catch (err) {
      setApiError(
        err instanceof Error ? err.message : 'Something went wrong generating your strategy.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const refineStrategy = async (instruction: string) => {
    if (!strategy) return;
    setRefineError(null);
    setIsRefining(true);

    if (strategySource === 'demo' || demoMode) {
      setTimeout(() => {
        const lower = instruction.toLowerCase();
        let nextInputs = { ...inputs };
        const budgetMatch = instruction.match(/₹?\s*([\d,]+)/);
        if (lower.includes('budget') && budgetMatch) {
          const parsed = Number(budgetMatch[1].replace(/,/g, ''));
          if (!Number.isNaN(parsed)) {
            nextInputs = { ...inputs, budgetAmount: parsed, budgetPreset: 'Custom Budget' };
            setInputs(nextInputs);
          }
        }
        const regenerated = buildDemoStrategy(nextInputs);
        if (lower.includes('day 3')) {
          regenerated.sevenDayPlan = regenerated.sevenDayPlan.map((row) =>
            row.day === 'Day 3'
              ? {
                  ...row,
                  theme: 'Interactive Poll + Behind-the-Scenes Hook',
                  caption: `Wait until you see how we pack ${nextInputs.productOrService} in ${nextInputs.businessLocation}. Vote A or B in our story poll and DM "PACK" for a surprise sample!`,
                }
              : row
          );
        } else if (lower.includes('whatsapp')) {
          regenerated.sevenDayPlan = regenerated.sevenDayPlan.map((row, i) =>
            i === 5
              ? {
                  ...row,
                  platform: 'WhatsApp',
                  caption: `Hi! Exclusive update from ${nextInputs.businessName}: Our fresh batch of ${nextInputs.productOrService} is ready in ${nextInputs.businessLocation}. Reply "MENU" for pricing & quick delivery today.`,
                }
              : row
          );
        } else if (lower.includes('caption')) {
          regenerated.sevenDayPlan = regenerated.sevenDayPlan.map((row) => ({
            ...row,
            caption: `Elevated & customer-focused: ${row.caption}`,
          }));
        }
        regenerated.summaryNote = `Demo Mode Update applied for "${instruction}".`;
        setStrategy(regenerated);
        setStrategyUpdatedAt(new Date().toISOString());
        setIsRefining(false);
      }, 400);
      return;
    }

    try {
      const data = await postJson<{ strategy: MarketingStrategyResult }>('/api/strategy/refine', {
        inputs,
        currentStrategy: strategy,
        instruction,
      });
      setStrategy(data.strategy);
      setStrategyUpdatedAt(new Date().toISOString());
    } catch (err) {
      setRefineError(err instanceof Error ? err.message : 'Unable to apply modification.');
    } finally {
      setIsRefining(false);
    }
  };

  const handleSaveProfileOnly = () => {
    const now = new Date().toISOString();
    setHasSavedProfile(true);
    setProfileUpdatedAt(now);
    setProfileNotice(
      'Business profile saved automatically. You will not need to re-enter these details again.'
    );
  };

  const handleResetWorkspace = () => {
    clearWorkspaceState();
    setHasSavedProfile(false);
    setInputs(EMPTY_PROFILE_INPUTS);
    setProfileUpdatedAt(null);
    setStrategy(null);
    setStrategyUpdatedAt(null);
    setChatMessages([]);
    setApiError(null);
    setRefineError(null);
    setProfileNotice(null);
    setImportedBriefName(null);
    onTabChange('builder');
  };

  const handleJumpToAudienceInProfile = () => {
    onTabChange('profile');
    setTimeout(() => {
      audienceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
  };

  return (
    <section id="ai-assistant" className="py-16 lg:py-24 bg-[#F8FAFC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Section Heading & Workspace Tabs */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-2.5">
            <p className="text-sm font-semibold text-[#6366F1]">AI Marketing Assistant</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#172554] [text-wrap:balance]">
              {hasSavedProfile && inputs.businessName
                ? `${inputs.businessName} · Marketing Workspace`
                : 'Build Your Personalised Marketing Strategy.'}
            </h2>
            <p className="text-base text-slate-600">
              {hasSavedProfile
                ? 'Your business details are saved automatically. Generate plans, refine captions, or chat with AI anytime—make profile changes only in Business Profile.'
                : 'Enter your business details once to generate your strategy. Future updates live separately in Business Profile.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {demoMode && (
              <button
                type="button"
                onClick={() => setDemoMode(false)}
                className="text-xs font-semibold text-amber-900 bg-amber-100 border border-amber-300 rounded-xl px-3.5 py-2.5 transition-colors cursor-pointer"
              >
                Demo Mode Active · Switch Back to Live AI
              </button>
            )}

            <div className="inline-flex flex-wrap items-center p-1 bg-slate-200/70 rounded-xl">
              <button
                type="button"
                onClick={() => onTabChange('builder')}
                className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'builder'
                    ? 'bg-white text-[#172554] shadow-xs'
                    : 'text-slate-600 hover:text-[#172554]'
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" />
                Strategy &amp; Plan
              </button>
              <button
                type="button"
                onClick={() => onTabChange('profile')}
                className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'profile'
                    ? 'bg-white text-[#172554] shadow-xs'
                    : 'text-slate-600 hover:text-[#172554]'
                }`}
              >
                <Building2 className="w-4 h-4" />
                Business Profile
              </button>
              <button
                type="button"
                onClick={() => onTabChange('chat')}
                className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'chat'
                    ? 'bg-white text-[#172554] shadow-xs'
                    : 'text-slate-600 hover:text-[#172554]'
                }`}
              >
                <MessageSquare className="w-4 h-4" />
                AI Chat Assistant
              </button>
              <button
                type="button"
                onClick={() => onTabChange('drive')}
                className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'drive'
                    ? 'bg-white text-[#172554] shadow-xs'
                    : 'text-slate-600 hover:text-[#172554]'
                }`}
              >
                <FolderOpen className="w-4 h-4" />
                Google Drive
              </button>
            </div>
          </div>
        </div>

        {/* Tab 1: Strategy & Plan (One-time setup OR Automated Saved Workspace) */}
        {activeTab === 'builder' && (
          <div className="space-y-8">
            {!hasSavedProfile ? (
              <BusinessProfileForm
                mode="onboarding"
                inputs={inputs}
                onChange={setInputs}
                isBusy={isGenerating}
                apiError={apiError}
                importedBriefName={importedBriefName}
                onOpenDriveImport={() => onTabChange('drive')}
                onSubmitGenerate={() => generateStrategy(false, false)}
              />
            ) : (
              <>
                {/* Compact Saved Business Profile Bar (No need to re-enter details!) */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Saved Profile Active
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{inputs.businessType}</span>
                      <span aria-hidden="true">·</span>
                      <span>{inputs.businessLocation}</span>
                      {strategyUpdatedAt && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            Updated {new Date(strategyUpdatedAt).toLocaleDateString()}
                          </span>
                        </>
                      )}
                    </div>
                    <div className="font-display text-lg font-bold text-[#172554]">
                      {inputs.businessName} — {inputs.productOrService}
                    </div>
                    <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="font-mono font-semibold text-[#172554] tabular-nums">
                        Budget: ₹{inputs.budgetAmount.toLocaleString('en-IN')}/mo
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Time: {inputs.availableTime}</span>
                      <span aria-hidden="true">·</span>
                      <span>Platforms: {inputs.platforms.join(', ')}</span>
                      <span aria-hidden="true">·</span>
                      <span>Goals: {inputs.goals.join(', ')}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onTabChange('profile')}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-[#172554] bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5 text-[#6366F1]" />
                      Edit Business Details
                    </button>

                    <button
                      type="button"
                      disabled={isGenerating}
                      onClick={() => generateStrategy(demoMode, false)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#172554] hover:bg-[#6366F1] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                    >
                      <Sparkles className="w-4 h-4 text-[#8B8CF6]" />
                      {isGenerating
                        ? 'Generating Plan...'
                        : strategy
                        ? 'Generate Fresh Week Plan'
                        : 'Generate My Marketing Strategy ✨'}
                    </button>
                  </div>
                </div>

                {apiError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3">
                      <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <div className="text-sm font-semibold text-red-900">
                          Could Not Complete Live AI Request
                        </div>
                        <p className="text-xs text-red-700">{apiError}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isGenerating}
                      onClick={() => generateStrategy(false, false)}
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#172554] hover:bg-[#6366F1] rounded-lg whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                    >
                      Retry
                    </button>
                  </div>
                )}

                {!isGenerating && !strategy && (
                  <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-4">
                    <Sparkles className="w-8 h-8 text-[#6366F1] mx-auto" />
                    <div className="space-y-1 max-w-md mx-auto">
                      <h3 className="font-display text-lg font-bold text-[#172554]">
                        Ready to Generate Your Strategy
                      </h3>
                      <p className="text-sm text-slate-600">
                        Your business profile for {inputs.businessName} is saved. Click below to
                        generate your personalised 8-part marketing strategy without re-entering any
                        details.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={isGenerating}
                      onClick={() => generateStrategy(false, false)}
                      className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#172554] hover:bg-[#6366F1] rounded-xl transition-colors cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4 text-[#8B8CF6]" />
                      Generate My Marketing Strategy ✨
                    </button>
                  </div>
                )}
              </>
            )}

            {/* Loading State Skeleton */}
            {isGenerating && (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 space-y-5 animate-pulse">
                <div className="h-6 bg-slate-200 rounded w-1/3" />
                <div className="h-4 bg-slate-100 rounded w-2/3" />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                  <div className="h-28 bg-slate-100 rounded-xl" />
                  <div className="h-28 bg-slate-100 rounded-xl" />
                  <div className="h-28 bg-slate-100 rounded-xl" />
                </div>
                <div className="h-48 bg-slate-100 rounded-xl" />
              </div>
            )}

            {/* Dynamic Results */}
            <div ref={resultsRef}>
              {!isGenerating && strategy && (
                <StrategyResults
                  inputs={inputs}
                  strategy={strategy}
                  source={strategySource}
                  isRefining={isRefining}
                  refineError={refineError}
                  isSavingDrive={isSavingDrive}
                  driveSavedLink={driveSavedLink}
                  driveSaveError={driveSaveError}
                  driveConnected={Boolean(driveToken)}
                  onSaveToDrive={handleSaveStrategyToDrive}
                  onRegenerate={() => generateStrategy(demoMode, false)}
                  onRefine={refineStrategy}
                  onUpdateStrategy={setStrategy}
                  onJumpToAudienceInput={handleJumpToAudienceInProfile}
                />
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Separate Business Profile Part (Only for future edits/changes) */}
        {activeTab === 'profile' && (
          <div className="space-y-4">
            {profileNotice && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900 flex items-center justify-between gap-3">
                <span className="font-medium">{profileNotice}</span>
                <button
                  type="button"
                  onClick={() => onTabChange('builder')}
                  className="font-semibold underline whitespace-nowrap cursor-pointer"
                >
                  Back to Strategy &amp; Plan
                </button>
              </div>
            )}

            <BusinessProfileForm
              mode="edit"
              inputs={inputs}
              onChange={(next) => {
                setProfileNotice(null);
                setInputs(next);
              }}
              isBusy={isGenerating}
              apiError={apiError}
              importedBriefName={importedBriefName}
              audienceSectionRef={audienceRef}
              onOpenDriveImport={() => onTabChange('drive')}
              onSaveProfileOnly={handleSaveProfileOnly}
              onSubmitGenerate={() => generateStrategy(false, true)}
              onResetWorkspace={handleResetWorkspace}
            />
          </div>
        )}

        {/* Tab 3: AI Chat Assistant */}
        {activeTab === 'chat' && (
          <MarketingChat
            inputs={inputs}
            currentStrategy={strategy}
            demoMode={demoMode}
            messages={chatMessages}
            onMessagesChange={setChatMessages}
            externalPrompt={queuedChatPrompt}
            onConsumeExternalPrompt={onConsumeQueuedPrompt}
          />
        )}

        {/* Tab 4: Google Drive */}
        {activeTab === 'drive' && (
          <GoogleDrivePanel
            driveUser={driveUser}
            driveToken={driveToken}
            isSigningIn={isSigningInDrive}
            authError={driveAuthError}
            currentInputs={inputs}
            currentStrategy={strategy}
            onSignIn={handleDriveSignIn}
            onSignOut={handleDriveSignOut}
            onImportBrief={(briefText, fileName) => {
              setInputs((prev) => ({
                ...prev,
                businessDescription: briefText,
              }));
              setImportedBriefName(fileName);
              onTabChange(hasSavedProfile ? 'profile' : 'builder');
            }}
          />
        )}
      </div>
    </section>
  );
}
