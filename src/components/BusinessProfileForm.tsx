import { RefObject, useState } from 'react';
import { AlertCircle, Check, Sparkles } from 'lucide-react';
import { DEFAULT_FORM_INPUTS } from '../data/demoStrategy';
import {
  AvailableTimeOption,
  BudgetPreset,
  MarketingFormInputs,
  MarketingGoal,
  MarketingPlatform,
} from '../types/marketing';
import { EMPTY_PROFILE_INPUTS } from '../utils/workspaceStorage';

interface BusinessProfileFormProps {
  mode: 'onboarding' | 'edit';
  inputs: MarketingFormInputs;
  onChange: (next: MarketingFormInputs) => void;
  isBusy: boolean;
  apiError: string | null;
  importedBriefName: string | null;
  audienceSectionRef?: RefObject<HTMLDivElement | null>;
  onOpenDriveImport: () => void;
  onSubmitGenerate: () => void;
  onSaveProfileOnly?: () => void;
  onResetWorkspace?: () => void;
}

const GOAL_OPTIONS: MarketingGoal[] = [
  'Increase Brand Awareness',
  'Get First 50 Customers',
  'Increase Sales',
  'Generate Leads',
  'Increase Social Media Engagement',
  'Launch a New Product',
];

const PLATFORM_OPTIONS: MarketingPlatform[] = [
  'Instagram',
  'WhatsApp',
  'Facebook',
  'YouTube',
  'LinkedIn',
  'Pinterest',
];

const BUDGET_PRESETS: { label: BudgetPreset; value: number }[] = [
  { label: '₹0 – Free Marketing', value: 0 },
  { label: '₹1,000', value: 1000 },
  { label: '₹2,500', value: 2500 },
  { label: '₹5,000', value: 5000 },
  { label: '₹10,000+', value: 10000 },
  { label: 'Custom Budget', value: 3000 },
];

const TIME_OPTIONS: AvailableTimeOption[] = [
  '30 minutes per day',
  '1 hour per day',
  '2 hours per day',
  '4+ hours per day',
];

export function validateBusinessProfile(inputs: MarketingFormInputs): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!inputs.businessName.trim()) errors.businessName = 'Please enter your business name.';
  if (!inputs.businessType.trim()) errors.businessType = 'Please specify your business type.';
  if (!inputs.productOrService.trim())
    errors.productOrService = 'Describe what product or service you offer.';
  if (!inputs.businessLocation.trim())
    errors.businessLocation = 'Enter your city, region, or online focus.';
  if (!inputs.businessDescription.trim())
    errors.businessDescription = 'Add a brief description of your business.';
  if (inputs.goals.length === 0) errors.goals = 'Select at least one marketing goal.';
  if (!inputs.ageGroup.trim()) errors.ageGroup = 'Specify a target age range.';
  if (!inputs.customerInterests.trim()) errors.customerInterests = 'Add 2–3 customer interests.';
  if (!inputs.targetMarket.trim()) errors.targetMarket = 'Specify your target market location.';
  if (inputs.platforms.length === 0) errors.platforms = 'Select at least one marketing platform.';
  if (inputs.budgetAmount < 0 || Number.isNaN(inputs.budgetAmount))
    errors.budgetAmount = 'Enter a valid budget amount in INR.';
  return errors;
}

export function BusinessProfileForm({
  mode,
  inputs,
  onChange,
  isBusy,
  apiError,
  importedBriefName,
  audienceSectionRef,
  onOpenDriveImport,
  onSubmitGenerate,
  onSaveProfileOnly,
  onResetWorkspace,
}: BusinessProfileFormProps) {
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [confirmingReset, setConfirmingReset] = useState(false);

  const toggleGoal = (goal: MarketingGoal) => {
    const exists = inputs.goals.includes(goal);
    onChange({
      ...inputs,
      goals: exists ? inputs.goals.filter((g) => g !== goal) : [...inputs.goals, goal],
    });
  };

  const togglePlatform = (platform: MarketingPlatform) => {
    const exists = inputs.platforms.includes(platform);
    onChange({
      ...inputs,
      platforms: exists
        ? inputs.platforms.filter((p) => p !== platform)
        : [...inputs.platforms, platform],
    });
  };

  const handleBudgetPreset = (preset: BudgetPreset, value: number) => {
    onChange({
      ...inputs,
      budgetPreset: preset,
      budgetAmount: preset === 'Custom Budget' ? inputs.budgetAmount || value : value,
    });
  };

  const handleValidateAndRun = (action: () => void) => {
    const errors = validateBusinessProfile(inputs);
    setValidationErrors(errors);
    if (Object.keys(errors).length === 0) {
      action();
    }
  };

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        handleValidateAndRun(onSubmitGenerate);
      }}
      className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-8"
    >
      {/* Form Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80">
        <div>
          <h3 className="font-display text-lg font-bold text-[#172554]">
            {mode === 'onboarding'
              ? 'One-Time Business Setup'
              : 'Saved Business Profile & Preferences'}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {importedBriefName
              ? `Imported brief from Google Drive: ${importedBriefName}`
              : mode === 'onboarding'
              ? 'Enter your business details once — MarketMate AI remembers them automatically for future sessions.'
              : 'Update only what changed. Your profile stays saved across visits so you never re-enter everything.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenDriveImport}
            className="px-3.5 py-2 text-xs font-semibold text-[#6366F1] bg-indigo-50/70 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Import from Drive
          </button>
          {mode === 'onboarding' && (
            <button
              type="button"
              onClick={() => {
                onChange(DEFAULT_FORM_INPUTS);
                setValidationErrors({});
              }}
              className="px-3.5 py-2 text-xs font-semibold text-[#172554] bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Fill Example
            </button>
          )}
          {mode === 'edit' && onResetWorkspace && !confirmingReset && (
            <button
              type="button"
              onClick={() => setConfirmingReset(true)}
              className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:text-red-700 bg-white hover:bg-red-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Switch / New Business
            </button>
          )}
          {mode === 'onboarding' && (
            <button
              type="button"
              onClick={() => {
                onChange(EMPTY_PROFILE_INPUTS);
                setValidationErrors({});
              }}
              className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:text-[#172554] bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Clear Form
            </button>
          )}
        </div>
      </div>

      {confirmingReset && onResetWorkspace && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-amber-900 font-medium">
            Clear your saved business profile, strategy, and chat history to start fresh with a
            different business?
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmingReset(false)}
              className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmingReset(false);
                onResetWorkspace();
              }}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer"
            >
              Confirm Reset
            </button>
          </div>
        </div>
      )}

      {/* A. Business Information */}
      <div className="space-y-4">
        <h4 className="font-display text-base font-bold text-[#172554]">A. Business Information</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label htmlFor="businessName" className="block text-sm font-medium text-[#1E293B]">
              Business Name
            </label>
            <input
              id="businessName"
              type="text"
              value={inputs.businessName}
              onChange={(e) => onChange({ ...inputs, businessName: e.target.value })}
              placeholder="e.g., Kora Botanics"
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#6366F1] focus:bg-white"
            />
            {validationErrors.businessName && (
              <p className="text-xs text-red-600">{validationErrors.businessName}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="businessType" className="block text-sm font-medium text-[#1E293B]">
              Business Type
            </label>
            <input
              id="businessType"
              type="text"
              value={inputs.businessType}
              onChange={(e) => onChange({ ...inputs, businessType: e.target.value })}
              placeholder="e.g., Home Bakery, D2C Skincare, Coaching Studio"
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#6366F1] focus:bg-white"
            />
            {validationErrors.businessType && (
              <p className="text-xs text-red-600">{validationErrors.businessType}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="productOrService" className="block text-sm font-medium text-[#1E293B]">
              Product or Service
            </label>
            <input
              id="productOrService"
              type="text"
              value={inputs.productOrService}
              onChange={(e) => onChange({ ...inputs, productOrService: e.target.value })}
              placeholder="e.g., Custom wedding cakes, cold-pressed oils, UI design"
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#6366F1] focus:bg-white"
            />
            {validationErrors.productOrService && (
              <p className="text-xs text-red-600">{validationErrors.productOrService}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="businessLocation" className="block text-sm font-medium text-[#1E293B]">
              Business Location
            </label>
            <input
              id="businessLocation"
              type="text"
              value={inputs.businessLocation}
              onChange={(e) => onChange({ ...inputs, businessLocation: e.target.value })}
              placeholder="e.g., Bengaluru, Mumbai, Pune, Pan-India"
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#6366F1] focus:bg-white"
            />
            {validationErrors.businessLocation && (
              <p className="text-xs text-red-600">{validationErrors.businessLocation}</p>
            )}
          </div>

          <div className="md:col-span-2 space-y-1.5">
            <label
              htmlFor="businessDescription"
              className="block text-sm font-medium text-[#1E293B]"
            >
              Business Description
            </label>
            <textarea
              id="businessDescription"
              rows={3}
              value={inputs.businessDescription}
              onChange={(e) => onChange({ ...inputs, businessDescription: e.target.value })}
              placeholder="Briefly describe what makes your product or service special..."
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#6366F1] focus:bg-white"
            />
            {validationErrors.businessDescription && (
              <p className="text-xs text-red-600">{validationErrors.businessDescription}</p>
            )}
          </div>
        </div>
      </div>

      {/* B. Marketing Goals */}
      <div className="space-y-3 pt-4 border-t border-slate-200/80">
        <div className="flex items-center justify-between">
          <h4 className="font-display text-base font-bold text-[#172554]">B. Marketing Goals</h4>
          <span className="text-xs text-slate-500">Select one or more</span>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {GOAL_OPTIONS.map((goal) => {
            const selected = inputs.goals.includes(goal);
            return (
              <button
                key={goal}
                type="button"
                onClick={() => toggleGoal(goal)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-xl border transition-colors cursor-pointer ${
                  selected
                    ? 'bg-[#172554] text-white border-[#172554]'
                    : 'bg-[#F8FAFC] text-[#1E293B] border-slate-200 hover:border-[#6366F1]'
                }`}
              >
                {selected && <Check className="w-3.5 h-3.5 text-[#8B8CF6]" />}
                {goal}
              </button>
            );
          })}
        </div>
        {validationErrors.goals && <p className="text-xs text-red-600">{validationErrors.goals}</p>}
      </div>

      {/* C. Target Audience */}
      <div ref={audienceSectionRef} className="space-y-4 pt-4 border-t border-slate-200/80">
        <h4 className="font-display text-base font-bold text-[#172554]">C. Target Audience</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="space-y-1.5">
            <label htmlFor="ageGroup" className="block text-sm font-medium text-[#1E293B]">
              Age Group
            </label>
            <input
              id="ageGroup"
              type="text"
              value={inputs.ageGroup}
              onChange={(e) => onChange({ ...inputs, ageGroup: e.target.value })}
              placeholder="e.g., 22–38"
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#6366F1] focus:bg-white"
            />
            {validationErrors.ageGroup && (
              <p className="text-xs text-red-600">{validationErrors.ageGroup}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="gender" className="block text-sm font-medium text-[#1E293B]">
              Gender (optional)
            </label>
            <input
              id="gender"
              type="text"
              value={inputs.gender}
              onChange={(e) => onChange({ ...inputs, gender: e.target.value })}
              placeholder="e.g., All, Women, Men"
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#6366F1] focus:bg-white"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="customerInterests" className="block text-sm font-medium text-[#1E293B]">
              Customer Interests
            </label>
            <input
              id="customerInterests"
              type="text"
              value={inputs.customerInterests}
              onChange={(e) => onChange({ ...inputs, customerInterests: e.target.value })}
              placeholder="e.g., Organic food, fitness, gifting"
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#6366F1] focus:bg-white"
            />
            {validationErrors.customerInterests && (
              <p className="text-xs text-red-600">{validationErrors.customerInterests}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="targetMarket" className="block text-sm font-medium text-[#1E293B]">
              Location / Target Market
            </label>
            <input
              id="targetMarket"
              type="text"
              value={inputs.targetMarket}
              onChange={(e) => onChange({ ...inputs, targetMarket: e.target.value })}
              placeholder="e.g., Tier-1 Indian Cities"
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#6366F1] focus:bg-white"
            />
            {validationErrors.targetMarket && (
              <p className="text-xs text-red-600">{validationErrors.targetMarket}</p>
            )}
          </div>
        </div>
      </div>

      {/* D. Budget + E. Platforms + F. Available Time */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-4 border-t border-slate-200/80">
        <div className="lg:col-span-5 space-y-3">
          <h4 className="font-display text-base font-bold text-[#172554]">
            D. Marketing Budget (INR ₹)
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {BUDGET_PRESETS.map((preset) => {
              const active = inputs.budgetPreset === preset.label;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => handleBudgetPreset(preset.label, preset.value)}
                  className={`px-3 py-2 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#6366F1] text-white border-[#6366F1]'
                      : 'bg-[#F8FAFC] text-[#1E293B] border-slate-200 hover:border-[#6366F1]'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-3 pt-1">
            <label
              htmlFor="budgetAmount"
              className="text-xs font-medium text-slate-600 whitespace-nowrap"
            >
              Exact Monthly Budget (₹):
            </label>
            <input
              id="budgetAmount"
              type="number"
              min={0}
              step={1}
              value={inputs.budgetAmount}
              onChange={(e) =>
                onChange({
                  ...inputs,
                  budgetPreset: 'Custom Budget',
                  budgetAmount: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-36 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 font-mono text-sm text-[#172554] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#6366F1] focus:bg-white"
            />
          </div>
          {validationErrors.budgetAmount && (
            <p className="text-xs text-red-600">{validationErrors.budgetAmount}</p>
          )}
        </div>

        <div className="lg:col-span-4 space-y-3">
          <h4 className="font-display text-base font-bold text-[#172554]">
            E. Marketing Platforms
          </h4>
          <div className="grid grid-cols-2 gap-2">
            {PLATFORM_OPTIONS.map((platform) => {
              const selected = inputs.platforms.includes(platform);
              return (
                <button
                  key={platform}
                  type="button"
                  onClick={() => togglePlatform(platform)}
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#172554] text-white border-[#172554]'
                      : 'bg-[#F8FAFC] text-[#1E293B] border-slate-200 hover:border-[#6366F1]'
                  }`}
                >
                  {selected && <Check className="w-3 h-3 text-[#8B8CF6]" />}
                  {platform}
                </button>
              );
            })}
          </div>
          {validationErrors.platforms && (
            <p className="text-xs text-red-600">{validationErrors.platforms}</p>
          )}
        </div>

        <div className="lg:col-span-3 space-y-3">
          <h4 className="font-display text-base font-bold text-[#172554]">F. Available Time</h4>
          <div className="space-y-2">
            {TIME_OPTIONS.map((time) => {
              const active = inputs.availableTime === time;
              return (
                <button
                  key={time}
                  type="button"
                  onClick={() => onChange({ ...inputs, availableTime: time })}
                  className={`w-full text-left px-3.5 py-2 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#6366F1] text-white border-[#6366F1]'
                      : 'bg-[#F8FAFC] text-[#1E293B] border-slate-200 hover:border-[#6366F1]'
                  }`}
                >
                  {time}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Error Banner */}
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
            disabled={isBusy}
            onClick={() => handleValidateAndRun(onSubmitGenerate)}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#172554] hover:bg-[#6366F1] rounded-lg whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            Retry
          </button>
        </div>
      )}

      {/* Submit Bar */}
      <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4">
        <p className="text-xs text-slate-500">
          {mode === 'onboarding'
            ? 'Your profile saves automatically so you never have to re-enter it on return visits.'
            : 'Saving updates your profile automatically; sync to refresh your strategy with the new details.'}
        </p>

        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto justify-end">
          {mode === 'edit' && onSaveProfileOnly && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => handleValidateAndRun(onSaveProfileOnly)}
              className="px-5 py-3.5 text-sm font-semibold text-[#172554] bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              Save Details Only
            </button>
          )}

          <button
            type="submit"
            disabled={isBusy}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 text-sm sm:text-base font-semibold text-white bg-[#172554] hover:bg-[#6366F1] rounded-xl shadow-sm transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-4 h-4 text-[#8B8CF6]" />
            {isBusy
              ? 'Generating Your Strategy...'
              : mode === 'onboarding'
              ? 'Save & Generate My Marketing Strategy ✨'
              : 'Save & Sync Strategy ✨'}
          </button>
        </div>
      </div>
    </form>
  );
}
