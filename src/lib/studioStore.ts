import { supabaseAdmin } from '@/lib/supabase';
import { DEFAULT_DISCOUNT_CODES, DiscountCode, Product } from '@/lib/catalog';
import { PortfolioProject } from '@/lib/portfolioCatalog';

export interface PublicReview {
  id: string;
  author: string;
  role: string;
  company: string;
  rating: number;
  content: string;
  verified?: boolean;
  approved?: boolean;
  created_at: string;
}

export interface PartnerApplication {
  id: string;
  name: string;
  email: string;
  discord: string;
  organization?: string;
  tier: 'bronze' | 'silver' | 'gold';
  platformUrl?: string;
  notes?: string;
  status: 'pending' | 'approved' | 'contacted' | 'declined';
  created_at: string;
}

export interface ProjectNote {
  id: string;
  request_id: string;
  author_name: string;
  author_email: string;
  author_role: 'client' | 'team' | 'admin';
  message: string;
  created_at: string;
}

export interface AccountingEntry {
  id: string;
  type: 'income' | 'expense' | 'payout';
  category: string;
  description: string;
  amount: number;
  reference?: string;
  counterparty?: string;
  date: string;
  synced_to_qb?: boolean;
  created_at: string;
}

export interface ActiveWorkSession {
  user_id: string;
  user_name: string;
  user_email: string;
  user_role: string;
  task_id?: string;
  task_title: string;
  note?: string;
  status: 'active' | 'paused' | 'idle';
  started_at: string;
  last_heartbeat_at: string;
  accumulated_seconds: number;
  resumed_at?: string | null;
}

export interface TimesheetLog {
  id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  task_id?: string;
  task_title: string;
  note?: string;
  started_at: string;
  ended_at: string;
  duration_seconds: number;
}

export interface StudioExtendedStore {
  productOverrides: Record<string, Partial<Product>>;
  customProducts: Product[];
  deletedProductIds: string[];
  soldProductIds: string[];
  discountCodes: DiscountCode[];
  portfolioOverrides: Record<string, Partial<PortfolioProject>>;
  customPortfolio: PortfolioProject[];
  deletedPortfolioIds: string[];
  submittedReviews: PublicReview[];
  deletedReviewIds: string[];
  partnerApplications: PartnerApplication[];
  fallbackMessages: any[];
  fallbackRequests: any[];
  requestNotes: ProjectNote[];
  accountingEntries: AccountingEntry[];
  activeWorkSessions: Record<string, ActiveWorkSession>;
  timesheetLogs: TimesheetLog[];
}

const DEFAULT_STUDIO_STORE: StudioExtendedStore = {
  productOverrides: {},
  customProducts: [],
  deletedProductIds: [],
  soldProductIds: [],
  discountCodes: DEFAULT_DISCOUNT_CODES,
  portfolioOverrides: {},
  customPortfolio: [],
  deletedPortfolioIds: [],
  submittedReviews: [],
  deletedReviewIds: [],
  partnerApplications: [],
  fallbackMessages: [],
  fallbackRequests: [],
  requestNotes: [],
  accountingEntries: [],
  activeWorkSessions: {},
  timesheetLogs: [],
};

// In-memory cache/fallback when Supabase credentials are placeholders in local dev
let memoryStudioStore: StudioExtendedStore = { ...DEFAULT_STUDIO_STORE };

function normalizeStore(raw: any): StudioExtendedStore {
  if (!raw || typeof raw !== 'object') {
    return { ...memoryStudioStore };
  }
  return {
    productOverrides: raw.productOverrides || {},
    customProducts: Array.isArray(raw.customProducts) ? raw.customProducts : [],
    deletedProductIds: Array.isArray(raw.deletedProductIds) ? raw.deletedProductIds : [],
    soldProductIds: Array.isArray(raw.soldProductIds) ? raw.soldProductIds : [],
    discountCodes:
      Array.isArray(raw.discountCodes) && raw.discountCodes.length > 0
        ? raw.discountCodes
        : DEFAULT_DISCOUNT_CODES,
    portfolioOverrides: raw.portfolioOverrides || {},
    customPortfolio: Array.isArray(raw.customPortfolio) ? raw.customPortfolio : [],
    deletedPortfolioIds: Array.isArray(raw.deletedPortfolioIds) ? raw.deletedPortfolioIds : [],
    submittedReviews: Array.isArray(raw.submittedReviews) ? raw.submittedReviews : [],
    deletedReviewIds: Array.isArray(raw.deletedReviewIds) ? raw.deletedReviewIds : [],
    partnerApplications: Array.isArray(raw.partnerApplications) ? raw.partnerApplications : [],
    fallbackMessages: Array.isArray(raw.fallbackMessages) ? raw.fallbackMessages : [],
    fallbackRequests: Array.isArray(raw.fallbackRequests) ? raw.fallbackRequests : [],
    requestNotes: Array.isArray(raw.requestNotes) ? raw.requestNotes : [],
    accountingEntries: Array.isArray(raw.accountingEntries) ? raw.accountingEntries : [],
    activeWorkSessions: raw.activeWorkSessions || {},
    timesheetLogs: Array.isArray(raw.timesheetLogs) ? raw.timesheetLogs : [],
  };
}

export async function getStudioStore(): Promise<StudioExtendedStore> {
  try {
    const { data, error } = await supabaseAdmin
      .from('site_content')
      .select('content')
      .eq('id', 1)
      .maybeSingle();

    if (error || !data?.content) {
      return normalizeStore(memoryStudioStore);
    }

    const normalized = normalizeStore(data.content.studioData);
    memoryStudioStore = normalized;
    return normalized;
  } catch {
    return normalizeStore(memoryStudioStore);
  }
}

export async function updateStudioStore(
  mutator: (current: StudioExtendedStore) => StudioExtendedStore
): Promise<StudioExtendedStore> {
  let existingContent: Record<string, any> = {};
  let currentStore = normalizeStore(memoryStudioStore);

  try {
    const { data } = await supabaseAdmin
      .from('site_content')
      .select('content')
      .eq('id', 1)
      .maybeSingle();

    if (data?.content && typeof data.content === 'object') {
      existingContent = data.content;
      currentStore = normalizeStore(data.content.studioData);
    }
  } catch {
    // Use memory fallback
  }

  const nextStore = mutator(currentStore);
  memoryStudioStore = nextStore;

  try {
    await supabaseAdmin.from('site_content').upsert({
      id: 1,
      content: {
        ...existingContent,
        studioData: nextStore,
      },
      updated_at: new Date().toISOString(),
    });
  } catch (err) {
    console.warn('[StudioStore] Supabase persistence bypassed, kept in memory:', err);
  }

  return nextStore;
}
