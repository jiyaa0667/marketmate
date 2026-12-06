import {
  ChatMessage,
  MarketingFormInputs,
  MarketingStrategyResult,
} from '../types/marketing';

const STORAGE_KEY = 'marketmate_ai_workspace_v1';

export interface PersistedWorkspaceState {
  hasSavedProfile: boolean;
  profile: MarketingFormInputs;
  profileUpdatedAt: string | null;
  strategy: MarketingStrategyResult | null;
  strategySource: 'live-ai' | 'demo';
  strategyUpdatedAt: string | null;
  chatMessages: ChatMessage[];
}

export const EMPTY_PROFILE_INPUTS: MarketingFormInputs = {
  businessName: '',
  businessType: '',
  productOrService: '',
  businessLocation: '',
  businessDescription: '',
  goals: ['Increase Brand Awareness'],
  ageGroup: '',
  gender: '',
  customerInterests: '',
  targetMarket: '',
  budgetPreset: '₹2,500',
  budgetAmount: 2500,
  platforms: ['Instagram', 'WhatsApp'],
  availableTime: '1 hour per day',
};

export function loadWorkspaceState(): PersistedWorkspaceState {
  const fallback: PersistedWorkspaceState = {
    hasSavedProfile: false,
    profile: EMPTY_PROFILE_INPUTS,
    profileUpdatedAt: null,
    strategy: null,
    strategySource: 'live-ai',
    strategyUpdatedAt: null,
    chatMessages: [],
  };

  if (typeof window === 'undefined') {
    return fallback;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedWorkspaceState>;
    if (!parsed || typeof parsed !== 'object') return fallback;

    return {
      hasSavedProfile: Boolean(parsed.hasSavedProfile),
      profile: parsed.profile
        ? { ...EMPTY_PROFILE_INPUTS, ...parsed.profile }
        : EMPTY_PROFILE_INPUTS,
      profileUpdatedAt:
        typeof parsed.profileUpdatedAt === 'string' ? parsed.profileUpdatedAt : null,
      strategy: parsed.strategy ?? null,
      strategySource: parsed.strategySource === 'demo' ? 'demo' : 'live-ai',
      strategyUpdatedAt:
        typeof parsed.strategyUpdatedAt === 'string' ? parsed.strategyUpdatedAt : null,
      chatMessages: Array.isArray(parsed.chatMessages) ? parsed.chatMessages : [],
    };
  } catch {
    return fallback;
  }
}

export function saveWorkspaceState(nextState: PersistedWorkspaceState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearWorkspaceState(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}
