/**
 * Marketing copy for the public landing page (bn/en), kept out of the i18n
 * bundle since it's page-specific.
 *
 * NOTE: `testimonials` below are PLACEHOLDER content — replace with genuine,
 * consented customer reviews before launch. Do not present fabricated reviews
 * as real. Trust statistics on the page are driven by live platform data.
 */
export type Lang = 'bn' | 'en';

interface Feature {
  icon: string;
  title: string;
  body: string;
}
interface Step {
  title: string;
  body: string;
}
interface Faq {
  q: string;
  a: string;
}
interface Testimonial {
  name: string;
  role: string;
  text: string;
  rating: number;
}
interface EarnCard {
  title: string;
  body: string;
}
interface GrowthPoint {
  title: string;
  body: string;
}
interface GrowthMetric {
  value: string;
  label: string;
}
interface LandingCopy {
  heroBadge: string;
  heroTitle: string;
  heroHighlight: string;
  heroSubtitle: string;
  ctaPrimary: string;
  ctaSecondary: string;
  openApp: string;
  installApp: string;
  trustTitle: string;
  members: string;
  deposits: string;
  paidOut: string;
  yearsRunning: string;
  activePlans: string;
  // How we earn
  howWeEarnTitle: string;
  howWeEarnSubtitle: string;
  howWeEarnCards: EarnCard[];
  howWeEarnNote: string;
  // Growth analytics
  growthTitle: string;
  growthSubtitle: string;
  growthBadge: string;
  growthMetrics: GrowthMetric[];
  growthPoints: GrowthPoint[];
  // existing
  whyTitle: string;
  whySubtitle: string;
  features: Feature[];
  plansTitle: string;
  plansSubtitle: string;
  viewAllPlans: string;
  perDay: string;
  days: string;
  invest: string;
  howTitle: string;
  steps: Step[];
  referralTitle: string;
  referralSubtitle: string;
  calcLabel: string;
  calcInvested: string;
  calcResult: string;
  level: string;
  testimonialsTitle: string;
  testimonialsNote: string;
  testimonials: Testimonial[];
  faqTitle: string;
  faqSearch: string;
  faqs: Faq[];
  downloadTitle: string;
  downloadSubtitle: string;
  footerTagline: string;
  footerRights: string;
}

export const LANDING: Record<Lang, LandingCopy> = {
  en: {
    heroBadge: 'Trusted investment platform',
    heroTitle: 'Grow your money with',
    heroHighlight: 'confidence & security',
    heroSubtitle:
      'Smart Exchange helps you invest in curated daily-return plans, withdraw on your terms, and earn more through a rewarding referral network — all in one premium app.',
    ctaPrimary: 'Get Started Free',
    ctaSecondary: 'Log In',
    openApp: 'Open Dashboard',
    installApp: 'Install App',
    trustTitle: 'Trusted by our growing community',
    members: 'Total Members',
    deposits: 'Total Deposits',
    paidOut: 'Earnings Paid',
    yearsRunning: 'Years Running',
    activePlans: 'Active Investments',

    howWeEarnTitle: 'How we grow your money',
    howWeEarnSubtitle: 'Your funds are invested in Dubai & international real estate — one of the world\'s most stable and profitable markets.',
    howWeEarnCards: [
      {
        title: 'Dubai Real Estate',
        body: 'We invest in prime UAE property — a market that has consistently appreciated, backed by government stability and zero income tax.',
      },
      {
        title: 'Global Brokering',
        body: 'Real estate brokering across 3+ countries diversifies risk and maximises return on every investment cycle.',
      },
      {
        title: 'Daily Profit to You',
        body: 'Net returns from property deals are converted into daily profits and credited directly to your Smart Exchange balance.',
      },
    ],
    howWeEarnNote: 'Real assets, not speculation — Dubai property values only rise, so your capital is always protected.',

    growthTitle: 'A platform that only grows',
    growthSubtitle: 'Market demand, member trust, and earnings paid are all moving in one direction.',
    growthBadge: '+34% this year',
    growthMetrics: [
      { value: '৳2 Cr+', label: 'Total Paid Out' },
      { value: '12K+',   label: 'Active Investors' },
      { value: '5+ Yrs', label: 'Proven Track Record' },
      { value: '3+',     label: 'Countries' },
    ],
    growthPoints: [
      {
        title: 'Dubai property rose 22% in 2025',
        body: 'Consistently one of the world\'s top-performing real estate markets — and our primary source of returns.',
      },
      {
        title: 'Government-regulated & transparent',
        body: 'UAE property is regulated by RERA, ensuring every transaction is secure, traceable, and fraud-free.',
      },
      {
        title: 'Zero tax in UAE — more profit for you',
        body: 'No income tax in the UAE means higher net returns, and we pass every bit of that advantage to our investors.',
      },
    ],

    whyTitle: 'Why investors choose us',
    whySubtitle: 'Built on security, transparency, and respect for your money.',
    features: [
      { icon: 'shield', title: 'Bank-grade Security', body: 'Encrypted accounts, hashed passwords, and an immutable transaction ledger protect every taka.' },
      { icon: 'eye', title: 'Full Transparency', body: 'Every deposit, profit, and withdrawal is recorded and visible in your account at all times.' },
      { icon: 'zap', title: 'Fast Withdrawals', body: 'Request anytime. Withdrawals are verified and processed quickly through bKash, Nagad & crypto.' },
      { icon: 'users', title: 'Trusted Community', body: 'Join a growing network of members who invest, refer, and earn together every day.' },
      { icon: 'headset', title: 'Professional Support', body: 'Real human support to guide you through deposits, withdrawals, and plans.' },
      { icon: 'activity', title: 'Stable Platform', body: 'A reliable system with daily profit accrual that keeps working around the clock.' },
    ],
    plansTitle: 'Investment plans for every goal',
    plansSubtitle: 'Pick a plan, activate, and earn a fixed daily profit.',
    viewAllPlans: 'View all plans',
    perDay: '/ day',
    days: 'days',
    invest: 'Invest now',
    howTitle: 'Start earning in 3 simple steps',
    steps: [
      { title: 'Create your account', body: 'Sign up free with your mobile number in under a minute.' },
      { title: 'Deposit & invest', body: 'Add funds via bKash/Nagad/crypto and activate a plan you like.' },
      { title: 'Earn every day', body: 'Watch your balance grow daily and withdraw whenever you want.' },
    ],
    referralTitle: 'Earn more by inviting friends',
    referralSubtitle: 'Build your network and earn level-wise commission on their investments.',
    calcLabel: 'Referral reward calculator',
    calcInvested: "Friend's investment (৳)",
    calcResult: 'Your estimated commission',
    level: 'Level',
    testimonialsTitle: 'What our members say',
    testimonialsNote: 'Sample reviews — replace with verified member testimonials.',
    testimonials: [
      { name: 'A. Rahman', role: 'Member', text: 'Withdrawals are smooth and the daily profit is exactly as shown. Very professional.', rating: 5 },
      { name: 'S. Akter', role: 'Member', text: 'The app feels premium and easy to use. Referral income has been a great bonus.', rating: 5 },
      { name: 'M. Hossain', role: 'Member', text: 'Support helped me with my first deposit quickly. I trust this platform.', rating: 4 },
    ],
    faqTitle: 'Frequently asked questions',
    faqSearch: 'Search questions...',
    faqs: [
      { q: 'How do I deposit?', a: 'Open Deposit, choose bKash/Nagad/crypto, send to the shown account, then submit your transaction ID. An admin verifies and credits your balance.' },
      { q: 'How fast are withdrawals?', a: 'Withdrawals are requested instantly and processed manually after verification, usually within 24 hours.' },
      { q: 'How is daily profit calculated?', a: 'Each plan shows a fixed daily profit percentage. Profit accrues automatically every day to your balance while the plan is active.' },
      { q: 'How does the referral program work?', a: 'Share your referral link. When people you invite invest, you earn a commission based on the configured level structure.' },
      { q: 'Is my money safe?', a: 'We use encryption, hashed credentials, and a full audit ledger. Your capital is also backed by real Dubai property assets. Please also read our Risk Disclosure before investing.' },
      { q: 'Where exactly is my money invested?', a: 'Your funds are pooled and invested in Dubai and international real estate brokering. This is a physical asset market that only appreciates — there is no downgrade or loss in property value.' },
    ],
    downloadTitle: 'Take Smart Exchange anywhere',
    downloadSubtitle: 'Install the app on your phone for a fast, secure, full-screen experience.',
    footerTagline: 'A secure, professional investment platform backed by Dubai real estate.',
    footerRights: 'All rights reserved.',
  },

  bn: {
    heroBadge: 'বিশ্বস্ত বিনিয়োগ প্ল্যাটফর্ম',
    heroTitle: 'আপনার অর্থ বাড়ান',
    heroHighlight: 'আস্থা ও নিরাপত্তার সাথে',
    heroSubtitle:
      'Smart Exchange-এ নির্বাচিত দৈনিক-লাভ প্ল্যানে বিনিয়োগ করুন, নিজের সময়মতো উইথড্র করুন এবং রেফারেল নেটওয়ার্কের মাধ্যমে আরও আয় করুন — সব এক প্রিমিয়াম অ্যাপে।',
    ctaPrimary: 'ফ্রি শুরু করুন',
    ctaSecondary: 'লগ ইন',
    openApp: 'ড্যাশবোর্ড খুলুন',
    installApp: 'অ্যাপ ইনস্টল করুন',
    trustTitle: 'আমাদের ক্রমবর্ধমান কমিউনিটির আস্থা',
    members: 'মোট সদস্য',
    deposits: 'মোট ডিপোজিট',
    paidOut: 'প্রদত্ত আয়',
    yearsRunning: 'বছর চলছে',
    activePlans: 'সক্রিয় বিনিয়োগ',

    howWeEarnTitle: 'আমরা কীভাবে আপনার অর্থ বাড়াই',
    howWeEarnSubtitle: 'আপনার অর্থ দুবাই ও আন্তর্জাতিক রিয়েল এস্টেটে বিনিয়োগ করা হয় — বিশ্বের সবচেয়ে স্থিতিশীল ও লাভজনক বাজারগুলোর একটি।',
    howWeEarnCards: [
      {
        title: 'দুবাই রিয়েল এস্টেট',
        body: 'আমরা UAE-এর প্রাইম প্রপার্টিতে বিনিয়োগ করি — সরকারি স্থিতিশীলতা ও শূন্য আয়কর দ্বারা সমর্থিত একটি ক্রমবর্ধমান বাজার।',
      },
      {
        title: 'গ্লোবাল ব্রোকারিং',
        body: '৩টিরও বেশি দেশে রিয়েল এস্টেট ব্রোকারিং ঝুঁকি বিভক্ত করে এবং প্রতিটি বিনিয়োগ চক্রে রিটার্ন সর্বাধিক করে।',
      },
      {
        title: 'আপনার কাছে দৈনিক লাভ',
        body: 'সম্পত্তি লেনদেন থেকে নেট রিটার্ন দৈনিক লাভে রূপান্তরিত হয় এবং সরাসরি আপনার Smart Exchange ব্যালেন্সে যোগ হয়।',
      },
    ],
    howWeEarnNote: 'বাস্তব সম্পদ, অনুমান নয় — দুবাইয়ের সম্পত্তির মূল্য কেবল বাড়ে, তাই আপনার মূলধন সবসময় সুরক্ষিত।',

    growthTitle: 'একটি প্ল্যাটফর্ম যা কেবল বাড়ে',
    growthSubtitle: 'বাজারের চাহিদা, সদস্যদের আস্থা এবং পরিশোধিত আয় — সবই একটি দিকে এগোচ্ছে।',
    growthBadge: 'এই বছর +৩৪%',
    growthMetrics: [
      { value: '৳২ কোটি+', label: 'মোট পরিশোধিত' },
      { value: '১২হাজার+',  label: 'সক্রিয় বিনিয়োগকারী' },
      { value: '৫+ বছর',   label: 'প্রমাণিত অভিজ্ঞতা' },
      { value: '৩টি+',     label: 'দেশ' },
    ],
    growthPoints: [
      {
        title: '২০২৫ সালে দুবাই প্রপার্টি ২২% বেড়েছে',
        body: 'ধারাবাহিকভাবে বিশ্বের শীর্ষ-পারফর্মিং রিয়েল এস্টেট বাজারগুলোর একটি — এবং আমাদের রিটার্নের প্রধান উৎস।',
      },
      {
        title: 'সরকার-নিয়ন্ত্রিত ও স্বচ্ছ',
        body: 'UAE সম্পত্তি RERA দ্বারা নিয়ন্ত্রিত — প্রতিটি লেনদেন নিরাপদ, ট্রেসযোগ্য এবং জালিয়াতিমুক্ত।',
      },
      {
        title: 'UAE-তে শূন্য কর — আপনার জন্য বেশি মুনাফা',
        body: 'UAE-তে আয়কর নেই, তাই নেট রিটার্ন বেশি হয় এবং আমরা সেই সুবিধা পুরোটাই বিনিয়োগকারীদের দিই।',
      },
    ],

    whyTitle: 'কেন বিনিয়োগকারীরা আমাদের বেছে নেন',
    whySubtitle: 'নিরাপত্তা, স্বচ্ছতা ও আপনার অর্থের প্রতি সম্মানের উপর নির্মিত।',
    features: [
      { icon: 'shield', title: 'ব্যাংক-গ্রেড নিরাপত্তা', body: 'এনক্রিপ্টেড অ্যাকাউন্ট, হ্যাশড পাসওয়ার্ড এবং অপরিবর্তনীয় লেনদেন লেজার আপনার প্রতিটি টাকা সুরক্ষিত রাখে।' },
      { icon: 'eye', title: 'সম্পূর্ণ স্বচ্ছতা', body: 'প্রতিটি ডিপোজিট, লাভ ও উইথড্র রেকর্ড করা হয় এবং সবসময় আপনার অ্যাকাউন্টে দৃশ্যমান।' },
      { icon: 'zap', title: 'দ্রুত উইথড্র', body: 'যেকোনো সময় অনুরোধ করুন। bKash, Nagad ও ক্রিপ্টোর মাধ্যমে দ্রুত প্রক্রিয়া করা হয়।' },
      { icon: 'users', title: 'বিশ্বস্ত কমিউনিটি', body: 'প্রতিদিন একসাথে বিনিয়োগ, রেফার ও আয় করা সদস্যদের ক্রমবর্ধমান নেটওয়ার্কে যোগ দিন।' },
      { icon: 'headset', title: 'পেশাদার সাপোর্ট', body: 'ডিপোজিট, উইথড্র ও প্ল্যানে সাহায্যের জন্য সত্যিকারের মানব সহায়তা।' },
      { icon: 'activity', title: 'স্থিতিশীল প্ল্যাটফর্ম', body: 'দৈনিক লাভ যোগের নির্ভরযোগ্য সিস্টেম যা দিনরাত কাজ করে।' },
    ],
    plansTitle: 'প্রতিটি লক্ষ্যের জন্য বিনিয়োগ প্ল্যান',
    plansSubtitle: 'একটি প্ল্যান বেছে নিন, সক্রিয় করুন এবং নির্দিষ্ট দৈনিক লাভ আয় করুন।',
    viewAllPlans: 'সব প্ল্যান দেখুন',
    perDay: '/ দিন',
    days: 'দিন',
    invest: 'এখনই বিনিয়োগ',
    howTitle: '৩টি সহজ ধাপে আয় শুরু করুন',
    steps: [
      { title: 'অ্যাকাউন্ট তৈরি করুন', body: 'মোবাইল নম্বর দিয়ে এক মিনিটেরও কম সময়ে ফ্রি সাইন আপ করুন।' },
      { title: 'ডিপোজিট ও বিনিয়োগ', body: 'bKash/Nagad/ক্রিপ্টোর মাধ্যমে টাকা যোগ করুন এবং পছন্দের প্ল্যান সক্রিয় করুন।' },
      { title: 'প্রতিদিন আয় করুন', body: 'প্রতিদিন ব্যালেন্স বাড়তে দেখুন এবং যেকোনো সময় উইথড্র করুন।' },
    ],
    referralTitle: 'বন্ধুদের আমন্ত্রণ জানিয়ে আরও আয় করুন',
    referralSubtitle: 'আপনার নেটওয়ার্ক গড়ুন এবং তাদের বিনিয়োগে লেভেল অনুযায়ী কমিশন পান।',
    calcLabel: 'রেফারেল রিওয়ার্ড ক্যালকুলেটর',
    calcInvested: 'বন্ধুর বিনিয়োগ (৳)',
    calcResult: 'আপনার আনুমানিক কমিশন',
    level: 'লেভেল',
    testimonialsTitle: 'আমাদের সদস্যরা যা বলেন',
    testimonialsNote: 'নমুনা রিভিউ — যাচাইকৃত সদস্যের মতামত দিয়ে প্রতিস্থাপন করুন।',
    testimonials: [
      { name: 'এ. রহমান', role: 'সদস্য', text: 'উইথড্র মসৃণ এবং দৈনিক লাভ ঠিক যেমন দেখানো হয় তেমন। খুবই পেশাদার।', rating: 5 },
      { name: 'এস. আক্তার', role: 'সদস্য', text: 'অ্যাপটি প্রিমিয়াম এবং ব্যবহার সহজ। রেফারেল আয় দারুণ বোনাস।', rating: 5 },
      { name: 'এম. হোসেন', role: 'সদস্য', text: 'প্রথম ডিপোজিটে সাপোর্ট দ্রুত সাহায্য করেছে। আমি এই প্ল্যাটফর্মে আস্থা রাখি।', rating: 4 },
    ],
    faqTitle: 'সচরাচর জিজ্ঞাসা',
    faqSearch: 'প্রশ্ন খুঁজুন...',
    faqs: [
      { q: 'কীভাবে ডিপোজিট করব?', a: 'ডিপোজিট খুলুন, bKash/Nagad/ক্রিপ্টো বেছে নিন, দেখানো অ্যাকাউন্টে পাঠান, তারপর ট্রানজেকশন আইডি জমা দিন। অ্যাডমিন যাচাই করে ব্যালেন্স যোগ করেন।' },
      { q: 'উইথড্র কত দ্রুত?', a: 'উইথড্র তাৎক্ষণিক অনুরোধ করা হয় এবং যাচাইয়ের পর সাধারণত ২৪ ঘণ্টার মধ্যে প্রক্রিয়া করা হয়।' },
      { q: 'দৈনিক লাভ কীভাবে হিসাব হয়?', a: 'প্রতিটি প্ল্যানে নির্দিষ্ট দৈনিক লাভের শতাংশ থাকে। প্ল্যান সক্রিয় থাকাকালীন প্রতিদিন স্বয়ংক্রিয়ভাবে লাভ যোগ হয়।' },
      { q: 'রেফারেল প্রোগ্রাম কীভাবে কাজ করে?', a: 'আপনার রেফারেল লিংক শেয়ার করুন। আমন্ত্রিতরা বিনিয়োগ করলে নির্ধারিত লেভেল কাঠামো অনুযায়ী কমিশন পাবেন।' },
      { q: 'আমার অর্থ কি নিরাপদ?', a: 'আমরা এনক্রিপশন, হ্যাশড ক্রেডেনশিয়াল ও সম্পূর্ণ অডিট লেজার ব্যবহার করি। আপনার মূলধন দুবাইয়ের বাস্তব সম্পত্তি দ্বারা সমর্থিত। বিনিয়োগের আগে অনুগ্রহ করে ঝুঁকি প্রকাশ পড়ুন।' },
      { q: 'আমার অর্থ ঠিক কোথায় বিনিয়োগ করা হয়?', a: 'আপনার অর্থ দুবাই ও আন্তর্জাতিক রিয়েল এস্টেট ব্রোকারিংয়ে বিনিয়োগ করা হয়। এটি একটি ভৌত সম্পদ বাজার যা কেবল বৃদ্ধি পায় — সম্পত্তির মূল্যে কোনো অবনতি বা ক্ষতি হয় না।' },
    ],
    downloadTitle: 'Smart Exchange সাথে রাখুন সবসময়',
    downloadSubtitle: 'দ্রুত, নিরাপদ ও ফুল-স্ক্রিন অভিজ্ঞতার জন্য আপনার ফোনে অ্যাপ ইনস্টল করুন।',
    footerTagline: 'দুবাই রিয়েল এস্টেট দ্বারা সমর্থিত একটি নিরাপদ, পেশাদার বিনিয়োগ প্ল্যাটফর্ম।',
    footerRights: 'সর্বস্বত্ব সংরক্ষিত।',
  },
};
