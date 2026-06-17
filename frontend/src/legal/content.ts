/**
 * Legal documents (bilingual). Keyed by slug then language.
 * Content is a template for compliance review — have a qualified lawyer
 * adapt it to your jurisdiction before going live.
 */
export type LegalSlug = 'terms' | 'privacy' | 'aml' | 'risk';
export type Lang = 'bn' | 'en';

export interface LegalSection {
  heading: string;
  body: string;
}
export interface LegalDoc {
  title: string;
  updated: string;
  sections: LegalSection[];
}

const lastUpdated = '2026-06-09';

export const LEGAL: Record<LegalSlug, Record<Lang, LegalDoc>> = {
  terms: {
    en: {
      title: 'Terms & Conditions',
      updated: lastUpdated,
      sections: [
        { heading: '1. Acceptance', body: 'By creating an account or using Smart Exchange ("the Platform") you agree to these Terms. If you do not agree, do not use the Platform.' },
        { heading: '2. Eligibility', body: 'You must be at least 18 years old and legally permitted to use investment services in your jurisdiction. You are responsible for compliance with your local laws.' },
        { heading: '3. Accounts', body: 'You are responsible for safeguarding your password and for all activity under your account. Notify support immediately of any unauthorised use. One person may hold one account.' },
        { heading: '4. Investments & Returns', body: 'Investment plans display an indicative daily profit rate. Returns are not guaranteed and depend on platform performance. Profit accrues daily to active plans and is credited to your balance.' },
        { heading: '5. Deposits & Withdrawals', body: 'Deposits and withdrawals are processed manually after admin verification. Minimum and maximum limits apply and may change. Withdrawal amounts are held from your balance while a request is pending and refunded if the request is rejected.' },
        { heading: '6. Referrals', body: 'Referral commissions are paid per the configured level structure when a referred user takes a qualifying action. Abuse, fake accounts, or self-referral may result in forfeiture and account suspension.' },
        { heading: '7. Prohibited Conduct', body: 'You may not use the Platform for fraud, money laundering, or any unlawful purpose, nor attempt to disrupt, reverse-engineer, or gain unauthorised access to the Platform.' },
        { heading: '8. Suspension & Termination', body: 'We may suspend or ban accounts that violate these Terms or applicable law, or where fraud or abuse is suspected.' },
        { heading: '9. Limitation of Liability', body: 'The Platform is provided "as is". To the maximum extent permitted by law, we are not liable for indirect or consequential losses, or for losses arising from investment decisions you make.' },
        { heading: '10. Changes', body: 'We may update these Terms. Continued use after changes constitutes acceptance.' },
      ],
    },
    bn: {
      title: 'শর্তাবলী',
      updated: lastUpdated,
      sections: [
        { heading: '১. সম্মতি', body: 'অ্যাকাউন্ট তৈরি বা Smart Exchange ("প্ল্যাটফর্ম") ব্যবহার করে আপনি এই শর্তাবলীতে সম্মত হচ্ছেন। সম্মত না হলে প্ল্যাটফর্ম ব্যবহার করবেন না।' },
        { heading: '২. যোগ্যতা', body: 'আপনাকে কমপক্ষে ১৮ বছর বয়সী এবং আপনার এলাকায় বিনিয়োগ সেবা ব্যবহারের জন্য আইনত অনুমোদিত হতে হবে। স্থানীয় আইন মেনে চলার দায়িত্ব আপনার।' },
        { heading: '৩. অ্যাকাউন্ট', body: 'আপনার পাসওয়ার্ড সুরক্ষিত রাখা এবং অ্যাকাউন্টের সমস্ত কার্যকলাপের দায়িত্ব আপনার। অননুমোদিত ব্যবহার হলে সাথে সাথে সাপোর্টে জানান। একজন ব্যক্তি একটি অ্যাকাউন্ট রাখতে পারবেন।' },
        { heading: '৪. বিনিয়োগ ও রিটার্ন', body: 'প্ল্যানে প্রদর্শিত দৈনিক লাভের হার নির্দেশক মাত্র। রিটার্ন নিশ্চিত নয় এবং প্ল্যাটফর্মের কার্যক্ষমতার উপর নির্ভরশীল। সক্রিয় প্ল্যানে প্রতিদিন লাভ যোগ হয়।' },
        { heading: '৫. ডিপোজিট ও উইথড্র', body: 'ডিপোজিট ও উইথড্র অ্যাডমিন যাচাইয়ের পর ম্যানুয়ালি প্রক্রিয়া করা হয়। সর্বনিম্ন ও সর্বোচ্চ সীমা প্রযোজ্য। অনুরোধ অপেক্ষমাণ থাকাকালীন উইথড্র পরিমাণ ব্যালেন্স থেকে আটকে রাখা হয়, প্রত্যাখ্যাত হলে ফেরত দেওয়া হয়।' },
        { heading: '৬. রেফারেল', body: 'নির্ধারিত লেভেল কাঠামো অনুযায়ী রেফারেল কমিশন প্রদান করা হয়। অপব্যবহার, ভুয়া অ্যাকাউন্ট বা নিজ-রেফারেলের ফলে কমিশন বাতিল ও অ্যাকাউন্ট স্থগিত হতে পারে।' },
        { heading: '৭. নিষিদ্ধ আচরণ', body: 'প্রতারণা, অর্থ পাচার বা যেকোনো বেআইনি কাজে প্ল্যাটফর্ম ব্যবহার করা যাবে না; প্ল্যাটফর্মে অননুমোদিত প্রবেশ বা ক্ষতির চেষ্টা নিষিদ্ধ।' },
        { heading: '৮. স্থগিতকরণ ও বাতিল', body: 'শর্ত বা আইন লঙ্ঘন, কিংবা প্রতারণার সন্দেহে আমরা অ্যাকাউন্ট স্থগিত বা ব্যান করতে পারি।' },
        { heading: '৯. দায়সীমা', body: 'প্ল্যাটফর্ম "যেমন আছে" ভিত্তিতে প্রদান করা হয়। আইনের সর্বোচ্চ সীমা পর্যন্ত, আপনার বিনিয়োগ সিদ্ধান্ত থেকে উদ্ভূত ক্ষতির জন্য আমরা দায়ী নই।' },
        { heading: '১০. পরিবর্তন', body: 'আমরা শর্তাবলী হালনাগাদ করতে পারি। পরিবর্তনের পর ব্যবহার চালিয়ে গেলে তা সম্মতি হিসেবে গণ্য হবে।' },
      ],
    },
  },
  privacy: {
    en: {
      title: 'Privacy Policy',
      updated: lastUpdated,
      sections: [
        { heading: '1. Data We Collect', body: 'We collect your mobile number, profile name, transaction details, device/IP information, and referral relationships needed to operate the service.' },
        { heading: '2. How We Use Data', body: 'To create and secure your account, process deposits/withdrawals, calculate profits and commissions, prevent fraud, and comply with legal obligations.' },
        { heading: '3. Sharing', body: 'We do not sell your data. We share limited data with payment verification staff and, where required, with regulators or law enforcement.' },
        { heading: '4. Security', body: 'Passwords are hashed (bcrypt). Access tokens are short-lived; refresh tokens are stored hashed. Traffic is encrypted in transit. No system is perfectly secure.' },
        { heading: '5. Retention', body: 'We retain account and transaction records as required for accounting and legal compliance, and delete or anonymise data when no longer needed.' },
        { heading: '6. Your Rights', body: 'You may request access to or correction of your data, subject to legal record-keeping requirements. Contact support to make a request.' },
      ],
    },
    bn: {
      title: 'গোপনীয়তা নীতি',
      updated: lastUpdated,
      sections: [
        { heading: '১. সংগৃহীত তথ্য', body: 'সেবা পরিচালনার জন্য আমরা আপনার মোবাইল নম্বর, প্রোফাইল নাম, লেনদেনের বিবরণ, ডিভাইস/আইপি তথ্য এবং রেফারেল সম্পর্ক সংগ্রহ করি।' },
        { heading: '২. তথ্যের ব্যবহার', body: 'অ্যাকাউন্ট তৈরি ও সুরক্ষা, ডিপোজিট/উইথড্র প্রক্রিয়াকরণ, লাভ ও কমিশন হিসাব, প্রতারণা প্রতিরোধ এবং আইনি বাধ্যবাধকতা পূরণে।' },
        { heading: '৩. তথ্য শেয়ার', body: 'আমরা আপনার তথ্য বিক্রি করি না। পেমেন্ট যাচাইকারী কর্মী এবং প্রয়োজনে নিয়ন্ত্রক/আইন প্রয়োগকারী সংস্থার সাথে সীমিত তথ্য শেয়ার করা হয়।' },
        { heading: '৪. নিরাপত্তা', body: 'পাসওয়ার্ড হ্যাশ করা হয় (bcrypt)। অ্যাক্সেস টোকেন স্বল্পমেয়াদী; রিফ্রেশ টোকেন হ্যাশ আকারে সংরক্ষিত। ট্রাফিক এনক্রিপ্ট করা হয়। কোনো সিস্টেম সম্পূর্ণ নিরাপদ নয়।' },
        { heading: '৫. সংরক্ষণ', body: 'হিসাব ও আইনি প্রয়োজনে অ্যাকাউন্ট ও লেনদেনের রেকর্ড সংরক্ষণ করা হয়; প্রয়োজন ফুরালে মুছে বা বেনামি করা হয়।' },
        { heading: '৬. আপনার অধিকার', body: 'আইনি রেকর্ড সংরক্ষণের শর্ত সাপেক্ষে আপনি আপনার তথ্য দেখতে বা সংশোধন করতে অনুরোধ করতে পারেন। সাপোর্টে যোগাযোগ করুন।' },
      ],
    },
  },
  aml: {
    en: {
      title: 'AML Policy',
      updated: lastUpdated,
      sections: [
        { heading: '1. Commitment', body: 'Smart Exchange prohibits money laundering and terrorist financing. We monitor activity and cooperate with authorities as required.' },
        { heading: '2. Identification', body: 'We may require identity verification (KYC) before processing certain deposits or withdrawals, especially for larger amounts.' },
        { heading: '3. Monitoring', body: 'Transactions are reviewed for suspicious patterns. We may delay, decline, or report transactions that appear unusual or unlawful.' },
        { heading: '4. Source of Funds', body: 'You confirm that funds you deposit are from lawful sources and are your own. We may request evidence of source of funds.' },
        { heading: '5. Reporting', body: 'Suspicious activity may be reported to the relevant financial intelligence unit without notice to you, where the law requires.' },
      ],
    },
    bn: {
      title: 'এএমএল নীতি',
      updated: lastUpdated,
      sections: [
        { heading: '১. অঙ্গীকার', body: 'Smart Exchange অর্থ পাচার ও সন্ত্রাসে অর্থায়ন নিষিদ্ধ করে। আমরা কার্যকলাপ পর্যবেক্ষণ করি এবং প্রয়োজনে কর্তৃপক্ষের সাথে সহযোগিতা করি।' },
        { heading: '২. পরিচয় যাচাই', body: 'নির্দিষ্ট ডিপোজিট/উইথড্র, বিশেষত বড় অঙ্কের ক্ষেত্রে, প্রক্রিয়ার আগে পরিচয় যাচাই (KYC) প্রয়োজন হতে পারে।' },
        { heading: '৩. পর্যবেক্ষণ', body: 'সন্দেহজনক প্যাটার্নের জন্য লেনদেন পর্যালোচনা করা হয়। অস্বাভাবিক বা বেআইনি মনে হলে আমরা লেনদেন বিলম্বিত, প্রত্যাখ্যান বা রিপোর্ট করতে পারি।' },
        { heading: '৪. তহবিলের উৎস', body: 'আপনি নিশ্চিত করছেন যে জমা করা অর্থ বৈধ উৎস থেকে এবং আপনার নিজের। আমরা উৎসের প্রমাণ চাইতে পারি।' },
        { heading: '৫. রিপোর্টিং', body: 'আইন অনুযায়ী, আপনাকে না জানিয়েই সন্দেহজনক কার্যকলাপ সংশ্লিষ্ট আর্থিক গোয়েন্দা সংস্থায় রিপোর্ট করা হতে পারে।' },
      ],
    },
  },
  risk: {
    en: {
      title: 'Risk Disclosure',
      updated: lastUpdated,
      sections: [
        { heading: '1. Capital at Risk', body: 'Investing involves risk. You may lose some or all of the funds you invest. Only invest money you can afford to lose.' },
        { heading: '2. No Guaranteed Returns', body: 'Displayed daily profit rates are targets, not promises. Actual returns can be lower, zero, or negative, and past performance does not predict future results.' },
        { heading: '3. Liquidity & Processing', body: 'Withdrawals are processed manually and may be delayed. Access to your funds is not instantaneous and is subject to verification.' },
        { heading: '4. Platform & Operational Risk', body: 'Returns and commissions depend on the platform’s continued operation. Operational, technical, or solvency issues could affect your ability to withdraw.' },
        { heading: '5. Regulatory Risk', body: 'Investment and referral-reward schemes may be subject to regulation. Changes in law or enforcement action could affect the service or your funds.' },
        { heading: '6. Your Responsibility', body: 'You make investment decisions independently and at your own risk. Seek independent financial advice if you are unsure.' },
      ],
    },
    bn: {
      title: 'ঝুঁকি প্রকাশ',
      updated: lastUpdated,
      sections: [
        { heading: '১. মূলধন ঝুঁকিতে', body: 'বিনিয়োগে ঝুঁকি রয়েছে। আপনি বিনিয়োগকৃত অর্থের কিছু বা সম্পূর্ণ হারাতে পারেন। যতটুকু হারানো সামর্থ্য আছে ততটুকুই বিনিয়োগ করুন।' },
        { heading: '২. নিশ্চিত রিটার্ন নেই', body: 'প্রদর্শিত দৈনিক লাভের হার লক্ষ্যমাত্রা, প্রতিশ্রুতি নয়। প্রকৃত রিটার্ন কম, শূন্য বা ঋণাত্মক হতে পারে; অতীত ফলাফল ভবিষ্যতের নিশ্চয়তা নয়।' },
        { heading: '৩. তারল্য ও প্রক্রিয়া', body: 'উইথড্র ম্যানুয়ালি প্রক্রিয়া হয় এবং বিলম্ব হতে পারে। আপনার অর্থে তাৎক্ষণিক প্রবেশাধিকার নেই এবং তা যাচাই সাপেক্ষ।' },
        { heading: '৪. প্ল্যাটফর্ম ও পরিচালন ঝুঁকি', body: 'রিটার্ন ও কমিশন প্ল্যাটফর্মের চলমান পরিচালনার উপর নির্ভরশীল। পরিচালন, কারিগরি বা সচ্ছলতা সংক্রান্ত সমস্যা উইথড্রকে প্রভাবিত করতে পারে।' },
        { heading: '৫. নিয়ন্ত্রক ঝুঁকি', body: 'বিনিয়োগ ও রেফারেল-রিওয়ার্ড স্কিম নিয়ন্ত্রণের আওতায় আসতে পারে। আইন পরিবর্তন বা প্রয়োগমূলক ব্যবস্থা সেবা বা আপনার অর্থকে প্রভাবিত করতে পারে।' },
        { heading: '৬. আপনার দায়িত্ব', body: 'আপনি স্বাধীনভাবে ও নিজ ঝুঁকিতে বিনিয়োগ সিদ্ধান্ত নেন। সন্দেহ থাকলে স্বাধীন আর্থিক পরামর্শ নিন।' },
      ],
    },
  },
};

export const LEGAL_LINKS: { slug: LegalSlug; en: string; bn: string }[] = [
  { slug: 'terms', en: 'Terms & Conditions', bn: 'শর্তাবলী' },
  { slug: 'privacy', en: 'Privacy Policy', bn: 'গোপনীয়তা নীতি' },
  { slug: 'aml', en: 'AML Policy', bn: 'এএমএল নীতি' },
  { slug: 'risk', en: 'Risk Disclosure', bn: 'ঝুঁকি প্রকাশ' },
];
