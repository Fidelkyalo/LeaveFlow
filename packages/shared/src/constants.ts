import { LanguageMetadata, LeaveCategoryCode, Permission, UserRole } from './types.js';

export const APP_NAME = 'LeaveFlow';
export const APP_TAGLINE_TEMPLATE = "You've got to rest, {name}.";

export function formatRestTagline(firstName: string, locale = 'en'): string {
  const safeName = firstName.trim() || 'there';
  switch (locale) {
    case 'sw':
      return `Unapaswa kupumzika, ${safeName}.`;
    case 'fr':
      return `Tu dois te reposer, ${safeName}.`;
    case 'ar':
    case 'ar-EG':
      return `عليك أن ترتاح، ${safeName}.`;
    case 'zh':
      return `你需要休息一下，${safeName}。`;
    case 'hi':
      return `आपको आराम करना चाहिए, ${safeName}।`;
    case 'es':
      return `Tienes que descansar, ${safeName}.`;
    case 'bn':
      return `আপনার বিশ্রাম নেওয়া উচিত, ${safeName}।`;
    case 'pt':
      return `Você precisa descansar, ${safeName}.`;
    case 'ru':
      return `Тебе нужно отдохнуть, ${safeName}.`;
    case 'id':
      return `Kamu harus beristirahat, ${safeName}.`;
    case 'ur':
      return `آپ کو آرام کرنا چاہیے، ${safeName}۔`;
    case 'de':
      return `Du musst dich ausruhen, ${safeName}.`;
    case 'ja':
      return `休むことも大切ですよ、${safeName}さん。`;
    case 'pcm':
      return `You gats rest well, ${safeName}.`;
    case 'mr':
      return `तुम्हाला विश्रांती घ्यायला हवी, ${safeName}.`;
    case 'vi':
      return `Bạn cần được nghỉ ngơi, ${safeName}.`;
    case 'te':
      return `మీరు విశ్రాంతి తీసుకోవాలి, ${safeName}.`;
    case 'ha':
      return `Ya kamata ka huta, ${safeName}.`;
    case 'tr':
      return `Dinlenmen gerekiyor, ${safeName}.`;
    default:
      return `You've got to rest, ${safeName}.`;
  }
}

export const LEAVE_CATEGORY_LABELS: Record<LeaveCategoryCode, string> = {
  ANNUAL: 'Annual Leave',
  SICK: 'Sick Leave',
  MATERNITY: 'Maternity Leave',
  PATERNITY: 'Paternity Leave',
  COMPASSIONATE: 'Compassionate Leave',
  BEREAVEMENT: 'Bereavement Leave',
  UNPAID: 'Unpaid Leave',
  STUDY: 'Study Leave',
  EMERGENCY: 'Emergency Leave',
  MARRIAGE: 'Marriage Leave',
  ADOPTION: 'Adoption Leave',
  TOIL: 'Time Off in Lieu',
};

export const ROLE_LABELS: Record<UserRole, string> = {
  PLATFORM_SUPER_ADMIN: 'Platform Super Administrator',
  ORGANIZATION_OWNER: 'Organization Owner',
  HR_ADMIN: 'HR Administrator',
  HR_MANAGER: 'HR Manager',
  DIRECTOR: 'Director',
  DEPARTMENT_HEAD: 'Department Head',
  LINE_MANAGER: 'Line Manager',
  EMPLOYEE: 'Employee',
  AUDITOR: 'Auditor',
};

export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  PLATFORM_SUPER_ADMIN: [
    'platform:manage_tenants',
    'org:manage',
    'org:billing',
    'employees:read_all',
    'employees:manage',
    'policies:read',
    'policies:manage',
    'workflows:manage',
    'leave:read_all',
    'documents:read_all',
    'documents:configure',
    'case_files:read_all',
    'case_files:export',
    'reports:read_all',
    'reports:export',
    'ai:hr_intelligence',
    'audit:read',
  ],
  ORGANIZATION_OWNER: [
    'org:manage',
    'org:billing',
    'employees:read_all',
    'employees:manage',
    'policies:read',
    'policies:manage',
    'workflows:manage',
    'leave:apply',
    'leave:check_eligibility',
    'leave:read_own',
    'leave:read_all',
    'leave:approve',
    'leave:delegate',
    'leave:override',
    'documents:read_own',
    'documents:read_all',
    'documents:configure',
    'case_files:read_own',
    'case_files:read_all',
    'case_files:export',
    'rtw:submit',
    'rtw:verify',
    'reports:read_all',
    'reports:export',
    'ai:employee_assistant',
    'ai:hr_intelligence',
    'audit:read',
  ],
  HR_ADMIN: [
    'org:manage',
    'employees:read_all',
    'employees:manage',
    'policies:read',
    'policies:manage',
    'workflows:manage',
    'leave:apply',
    'leave:check_eligibility',
    'leave:read_own',
    'leave:read_all',
    'leave:approve',
    'leave:delegate',
    'documents:read_own',
    'documents:read_all',
    'documents:configure',
    'case_files:read_own',
    'case_files:read_all',
    'case_files:export',
    'rtw:submit',
    'rtw:verify',
    'reports:read_all',
    'reports:export',
    'ai:employee_assistant',
    'ai:hr_intelligence',
    'audit:read',
  ],
  HR_MANAGER: [
    'employees:read_all',
    'employees:manage',
    'policies:read',
    'policies:manage',
    'workflows:manage',
    'leave:apply',
    'leave:check_eligibility',
    'leave:read_own',
    'leave:read_all',
    'leave:approve',
    'leave:delegate',
    'documents:read_own',
    'documents:read_all',
    'case_files:read_own',
    'case_files:read_all',
    'case_files:export',
    'rtw:submit',
    'rtw:verify',
    'reports:read_all',
    'reports:export',
    'ai:employee_assistant',
    'ai:hr_intelligence',
    'audit:read',
  ],
  DIRECTOR: [
    'employees:read_all',
    'policies:read',
    'leave:apply',
    'leave:check_eligibility',
    'leave:read_own',
    'leave:read_all',
    'leave:approve',
    'leave:delegate',
    'documents:read_own',
    'documents:read_all',
    'case_files:read_own',
    'case_files:read_all',
    'rtw:submit',
    'reports:read_all',
    'reports:export',
    'ai:employee_assistant',
    'ai:hr_intelligence',
  ],
  DEPARTMENT_HEAD: [
    'employees:read_team',
    'policies:read',
    'leave:apply',
    'leave:check_eligibility',
    'leave:read_own',
    'leave:read_team',
    'leave:approve',
    'leave:delegate',
    'documents:read_own',
    'case_files:read_own',
    'case_files:read_team',
    'rtw:submit',
    'reports:read_team',
    'ai:employee_assistant',
  ],
  LINE_MANAGER: [
    'employees:read_team',
    'policies:read',
    'leave:apply',
    'leave:check_eligibility',
    'leave:read_own',
    'leave:read_team',
    'leave:approve',
    'leave:delegate',
    'documents:read_own',
    'case_files:read_own',
    'case_files:read_team',
    'rtw:submit',
    'reports:read_team',
    'ai:employee_assistant',
  ],
  EMPLOYEE: [
    'policies:read',
    'leave:apply',
    'leave:check_eligibility',
    'leave:read_own',
    'documents:read_own',
    'case_files:read_own',
    'rtw:submit',
    'ai:employee_assistant',
  ],
  AUDITOR: [
    'employees:read_all',
    'policies:read',
    'leave:read_all',
    'documents:read_all',
    'case_files:read_all',
    'case_files:export',
    'reports:read_all',
    'reports:export',
    'audit:read',
  ],
};

export function hasPermission(role: UserRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

/**
 * All 21 languages specified in the LeaveFlow global strategy — now active with UI dictionaries and RTL support.
 */
export const SUPPORTED_LANGUAGES: LanguageMetadata[] = [
  { code: 'en', name: 'English', nativeName: 'English', dir: 'ltr', tier: 'READY' },
  { code: 'sw', name: 'Kiswahili', nativeName: 'Kiswahili', dir: 'ltr', tier: 'READY' },
  { code: 'fr', name: 'French', nativeName: 'Français', dir: 'ltr', tier: 'READY' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', dir: 'rtl', tier: 'READY' },
  { code: 'zh', name: 'Mandarin Chinese', nativeName: '中文', dir: 'ltr', tier: 'READY' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', dir: 'ltr', tier: 'READY' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', dir: 'ltr', tier: 'READY' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', dir: 'ltr', tier: 'READY' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', dir: 'ltr', tier: 'READY' },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', dir: 'ltr', tier: 'READY' },
  { code: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia', dir: 'ltr', tier: 'READY' },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', dir: 'rtl', tier: 'READY' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', dir: 'ltr', tier: 'READY' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', dir: 'ltr', tier: 'READY' },
  { code: 'pcm', name: 'Nigerian Pidgin', nativeName: 'Naijá', dir: 'ltr', tier: 'READY' },
  { code: 'ar-EG', name: 'Egyptian Arabic', nativeName: 'العربية المصرية', dir: 'rtl', tier: 'READY' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', dir: 'ltr', tier: 'READY' },
  { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt', dir: 'ltr', tier: 'READY' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', dir: 'ltr', tier: 'READY' },
  { code: 'ha', name: 'Hausa', nativeName: 'Hausa', dir: 'ltr', tier: 'READY' },
  { code: 'tr', name: 'Turkish', nativeName: 'Türkçe', dir: 'ltr', tier: 'READY' },
];
