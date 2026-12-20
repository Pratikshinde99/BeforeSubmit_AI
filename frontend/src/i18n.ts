import { LanguageCode } from "./types";

export interface VerificationFactorItem {
  title: string;
  detail: string;
  tag: string;
}

export interface UIStrings {
  appName: string;
  tagline: string;
  // Auth screen
  authHeadline: string;
  authSubheadline: string;
  authPillars: { title: string; desc: string }[];
  signInTab: string;
  signUpTab: string;
  fullNameLabel: string;
  fullNamePlaceholder: string;
  emailLabel: string;
  emailPlaceholder: string;
  passwordLabel: string;
  passwordPlaceholder: string;
  signInSubmit: string;
  signUpSubmit: string;
  authSwitchToSignUp: string;
  authSwitchToSignIn: string;
  authErrInvalid: string;
  authErrExists: string;
  authErrNotFound: string;
  authErrWrongPassword: string;
  signOutBtn: string;
  // Navigation & Settings
  navHome: string;
  navVerify: string;
  navReport: string;
  navHistory: string;
  // Home & Scheme Directory
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  getStartedBtn: string;
  exploreSchemesBtn: string;
  heroStats: { value: string; label: string }[];
  directoryTitle: string;
  directorySubtitle: string;
  searchPlaceholder: string;
  categoryAll: string;
  categoryOpenEbc: string;
  categoryObc: string;
  categorySc: string;
  categoryHostelMinority: string;
  incomeLimitLabel: string;
  benefitLabel: string;
  docsCheckedLabel: string;
  selectSchemeBtn: string;
  selectedSchemeBtn: string;
  changeSchemeBtn: string;
  noSchemesFound: string;
  settingsBtn: string;
  settingsTitle: string;
  themeLabel: string;
  themeLight: string;
  themeDark: string;
  themeSystem: string;
  fontScaleLabel: string;
  scaleNormal: string;
  scaleComfortable: string;
  scaleLarge: string;
  voiceSpeedLabel: string;
  technicalMetaLabel: string;
  technicalMetaDesc: string;
  resetSettings: string;
  chooseLanguage: string;
  // Workspace & Scheme
  welcomeBack: string;
  activeSchemeTag: string;
  schemeName: string;
  schemeScope: string;
  uploadTitle: string;
  uploadSubtitle: string;
  dropzoneHint: string;
  browseFiles: string;
  sampleMenuLabel: string;
  loadSampleIssues: string;
  loadSampleCorrected: string;
  selectedFiles: string;
  previewBtn: string;
  removeFile: string;
  replaceFile: string;
  clearAll: string;
  runPreflight: string;
  runRecheck: string;
  // Trust Panel ("What We Verify")
  trustPanelTitle: string;
  trustPanelSubtitle: string;
  verificationFactors: VerificationFactorItem[];
  tabWhatWeCheck: string;
  tabDocPreview: string;
  // Analyze
  analyzingTitle: string;
  analyzingStages: string[];
  elapsedLabel: string;
  filesCountLabel: string;
  errorTitle: string;
  retryBtn: string;
  backToUpload: string;
  // Report
  reportTitle: string;
  recheckBanner: string;
  pendingChangesBanner: string;
  filterAll: string;
  summaryFix: string;
  summaryReview: string;
  summaryPass: string;
  statusLabels: {
    FIX: string;
    REVIEW: string;
    PASS: string;
  };
  observedLabel: string;
  expectedLabel: string;
  nextStepLabel: string;
  evidenceLabel: string;
  officialSourceLabel: string;
  previousStatusLabel: string;
  newStatusLabel: string;
  inspectEvidenceBtn: string;
  attachMissingBtn: string;
  replaceCitedBtn: string;
  listenSummaryBtn: string;
  stopListeningBtn: string;
  listenCardBtn: string;
  copyChecklistBtn: string;
  copiedChecklistMsg: string;
  printSlipBtn: string;
  openInspectorBtn: string;
  closeInspectorBtn: string;
  inspectorTitle: string;
  inspectorEmpty: string;
  citedQuoteLabel: string;
  extractedFieldsLabel: string;
  zoomFit: string;
  zoom100: string;
  zoom150: string;
  expandWidth: string;
  normalWidth: string;
  correctAndRecheckBtn: string;
  startNewRunBtn: string;
  docsProcessedTitle: string;
  warningsTitle: string;
  // History
  historyTitle: string;
  historySubtitle: string;
  historyEmptyTitle: string;
  historyEmptyDesc: string;
  openHistoryReportBtn: string;
  deleteHistoryBtn: string;
  clearHistoryBtn: string;
  recentChecksLabel: string;
  footerNote: string;
  // Grounded Q&A Assistant
  askAssistantBtn: string;
  askCardBtn: string;
  assistantTitle: string;
  assistantSubtitle: string;
  assistantAllChecks: string;
  assistantInputPlaceholder: string;
  assistantSendBtn: string;
  assistantMicStart: string;
  assistantMicStop: string;
  assistantListening: string;
  assistantAutoSpeak: string;
  assistantGroundedBadge: string;
  assistantSuggestedLabel: string;
  assistantReadOnlyNote: string;
  assistantThinking: string;
}

export const UI_COPY: Record<LanguageCode, UIStrings> = {
  en: {
    appName: "BeforeSubmit AI",
    tagline: "Pre-submission scholarship verification",
    authHeadline: "Submit your scholarship application with complete confidence.",
    authSubheadline:
      "Catch missing certificates, wrong financial years, and cross-document name discrepancies in English, Marathi, or Hindi before you apply.",
    authPillars: [
      {
        title: "Document-by-Document Verification",
        desc: "Validates marksheets, Maharashtra domicile, income validity, family undertaking, and CAP allotment.",
      },
      {
        title: "Side-by-Side Evidence Review",
        desc: "Inspect exact highlighted lines directly against your uploaded PDFs and scans at full resolution.",
      },
      {
        title: "Isolated Personal History",
        desc: "Every verification run and document set stays organized in your own account history.",
      },
    ],
    signInTab: "Sign In",
    signUpTab: "Create Account",
    fullNameLabel: "Full Name",
    fullNamePlaceholder: "Enter your full name",
    emailLabel: "Email Address",
    emailPlaceholder: "you@example.com",
    passwordLabel: "Password",
    passwordPlaceholder: "Minimum 4 characters",
    signInSubmit: "Sign in to workspace",
    signUpSubmit: "Create account & continue",
    authSwitchToSignUp: "Don't have an account? Create one",
    authSwitchToSignIn: "Already have an account? Sign in",
    authErrInvalid: "Please enter a valid email address, name, and password (4+ characters).",
    authErrExists: "An account with this email already exists. Please sign in instead.",
    authErrNotFound: "No account found for this email on this device. Create your account in one click.",
    authErrWrongPassword: "Incorrect password. Please try again.",
    signOutBtn: "Sign out",
    navHome: "Schemes",
    navVerify: "Verify Documents",
    navReport: "Current Report",
    navHistory: "History",
    heroBadge: "Maharashtra Student Scholarship Companion · AY 2026-27",
    heroTitle: "Verify Your Scholarship Documents Before You Apply",
    heroSubtitle:
      "Select your MahaDBT scholarship scheme, upload your application packet, and get a clear numbered checklist in English, Marathi, or Hindi — catching missing proofs and date mismatches early.",
    getStartedBtn: "Get Started",
    exploreSchemesBtn: "Browse MahaDBT Schemes",
    heroStats: [
      { value: "6 Schemes", label: "MahaDBT Maharashtra Rules" },
      { value: "7 Checks", label: "Numbered Point-by-Point Review" },
      { value: "3 Languages", label: "English · मराठी · हिन्दी" },
    ],
    directoryTitle: "Explore Maharashtra Scholarship Schemes",
    directorySubtitle:
      "Search by scheme name, category, or department to verify your documents against that scheme's publicly published criteria.",
    searchPlaceholder: "Search schemes (e.g. Rajarshi Shahu, EBC, Panjabrao Hostel, OBC, SC, Minority)...",
    categoryAll: "All Schemes",
    categoryOpenEbc: "Open / EBC / EWS",
    categoryObc: "OBC / Freeship",
    categorySc: "SC Post-Matric",
    categoryHostelMinority: "Hostel & Minority",
    incomeLimitLabel: "Income Ceiling",
    benefitLabel: "Key Benefit",
    docsCheckedLabel: "Documents Verified",
    selectSchemeBtn: "Verify for This Scheme",
    selectedSchemeBtn: "Continue with Selected Scheme",
    changeSchemeBtn: "Change Scheme",
    noSchemesFound: "No schemes matched your search. Try clearing the search filter.",
    settingsBtn: "Settings",
    settingsTitle: "Preferences",
    themeLabel: "Appearance",
    themeLight: "Light",
    themeDark: "Dark",
    themeSystem: "System",
    fontScaleLabel: "Text Size",
    scaleNormal: "Standard",
    scaleComfortable: "Medium",
    scaleLarge: "Large",
    voiceSpeedLabel: "Voice Readout Speed",
    technicalMetaLabel: "Advanced Details",
    technicalMetaDesc: "Display extracted field tables and internal check codes",
    resetSettings: "Reset defaults",
    chooseLanguage: "Language",
    welcomeBack: "Welcome,",
    activeSchemeTag: "Active Scholarship Scheme",
    schemeName:
      "Rajarshi Chhatrapati Shahu Maharaj Shikshan Shulkh Shishyavrutti Yojna (Technical Education)",
    schemeScope: "Fresh Application · First-Year BE / B.Tech · Academic Year 2026-27",
    uploadTitle: "Upload Your Application Documents",
    uploadSubtitle:
      "Add your application draft and supporting certificates (PDF, PNG, or JPEG — up to 10 files, 5 MB each).",
    dropzoneHint: "Drag and drop your PDFs or scans here, or browse from your device",
    browseFiles: "Select Documents",
    sampleMenuLabel: "Try with sample packet",
    loadSampleIssues: "Sample Packet — Needs Corrections (6 files)",
    loadSampleCorrected: "Sample Packet — Complete Set (7 files)",
    selectedFiles: "Selected Documents",
    previewBtn: "View",
    removeFile: "Remove",
    replaceFile: "Replace",
    clearAll: "Remove all",
    runPreflight: "Verify Documents",
    runRecheck: "Re-verify Updated Documents",
    trustPanelTitle: "Documents & Factors We Verify",
    trustPanelSubtitle:
      "Every check cross-references your uploaded files against official scheme requirements:",
    verificationFactors: [
      {
        title: "SSC & HSC Marksheets",
        detail: "Confirms clear, readable Class 10 and Class 12 completion records.",
        tag: "Academic",
      },
      {
        title: "Maharashtra Domicile Proof",
        detail: "Verifies supporting domicile certificate confirming Maharashtra state residency.",
        tag: "Residency",
      },
      {
        title: "Income Certificate Validity Period",
        detail: "Checks that your family income certificate covers Financial Year 2025-26.",
        tag: "Validity",
      },
      {
        title: "Annual Family Income Ceiling",
        detail: "Verifies total annual family income does not exceed ₹8,00,000.",
        tag: "Eligibility",
      },
      {
        title: "Family Beneficiary Undertaking",
        detail: "Confirms current-year declaration with no more than 2 beneficiaries in the family.",
        tag: "Declaration",
      },
      {
        title: "CAP Admission Allotment Letter",
        detail: "Ensures official Centralized Admission Process (CAP) allotment proof is attached.",
        tag: "Admission",
      },
      {
        title: "Cross-Document Name Consistency",
        detail: "Highlights spelling or middle-name variations across all uploaded certificates.",
        tag: "Identity",
      },
    ],
    tabWhatWeCheck: "What We Verify",
    tabDocPreview: "Document Preview",
    analyzingTitle: "Verifying Your Documents",
    analyzingStages: [
      "Checking file integrity and formats",
      "Reading certificates and extracting page-level evidence",
      "Cross-checking eligibility requirements and dates",
      "Preparing your verification checklist",
    ],
    elapsedLabel: "Time",
    filesCountLabel: "Files",
    errorTitle: "Verification could not be completed",
    retryBtn: "Try Again",
    backToUpload: "Back to Documents",
    reportTitle: "Verification Report",
    recheckBanner:
      "Updated comparison — showing previous vs. current status after your document changes.",
    pendingChangesBanner:
      "You updated your documents — click Re-verify to refresh your report.",
    filterAll: "All Checks",
    summaryFix: "Action Needed",
    summaryReview: "Needs Review",
    summaryPass: "Verified",
    statusLabels: {
      FIX: "Action Needed",
      REVIEW: "Review",
      PASS: "Verified",
    },
    observedLabel: "Found in Your Documents",
    expectedLabel: "Requirement",
    nextStepLabel: "Recommended Next Step",
    evidenceLabel: "Document Evidence (Click to view in document)",
    officialSourceLabel: "Scheme Guidelines",
    previousStatusLabel: "Before",
    newStatusLabel: "Now",
    inspectEvidenceBtn: "View Document",
    attachMissingBtn: "Add Missing Document",
    replaceCitedBtn: "Replace Document",
    listenSummaryBtn: "Listen",
    stopListeningBtn: "Stop",
    listenCardBtn: "Read aloud",
    copyChecklistBtn: "Copy Checklist",
    copiedChecklistMsg: "Copied",
    printSlipBtn: "Print Checklist",
    openInspectorBtn: "Show Document",
    closeInspectorBtn: "Hide Document",
    inspectorTitle: "Document Viewer",
    inspectorEmpty: "Select any document or evidence quote to inspect it at full clarity.",
    citedQuoteLabel: "Highlighted Text from Document",
    extractedFieldsLabel: "Extracted Document Details",
    zoomFit: "Fit",
    zoom100: "100%",
    zoom150: "150%",
    expandWidth: "Expand",
    normalWidth: "Split",
    correctAndRecheckBtn: "Update Documents & Re-verify",
    startNewRunBtn: "New Verification",
    docsProcessedTitle: "Reviewed Documents",
    warningsTitle: "Notes",
    historyTitle: "Your Verification History",
    historySubtitle: "Only checks performed under your account are stored and shown here.",
    historyEmptyTitle: "No previous checks yet",
    historyEmptyDesc:
      "Once you verify an application packet, your reports and documents will appear here for easy follow-up.",
    openHistoryReportBtn: "Open Report",
    deleteHistoryBtn: "Delete",
    clearHistoryBtn: "Clear all history",
    recentChecksLabel: "Your Recent Checks",
    footerNote: "BeforeSubmit AI · Pre-submission scholarship verification in English, मराठी & हिन्दी",
    askAssistantBtn: "Ask Assistant",
    askCardBtn: "Ask How to Fix",
    assistantTitle: "Scholarship Guidance Assistant",
    assistantSubtitle: "Speak or type in English, मराठी, or हिन्दी — grounded in your report.",
    assistantAllChecks: "All 7 Report Checks",
    assistantInputPlaceholder: "Ask why a check was flagged or how to obtain a certificate...",
    assistantSendBtn: "Send",
    assistantMicStart: "Speak question",
    assistantMicStop: "Stop listening",
    assistantListening: "Listening... speak clearly now",
    assistantAutoSpeak: "Auto-read replies",
    assistantGroundedBadge: "Grounded via Rule Engine",
    assistantSuggestedLabel: "Common questions",
    assistantReadOnlyNote:
      "Read-only guidance — check statuses never change through chat; replace documents to re-verify.",
    assistantThinking: "Checking your report & MahaDBT guidelines...",
  },
  mr: {
    appName: "BeforeSubmit AI",
    tagline: "शिष्यवृत्ती अर्ज पूर्व-तपासणी",
    authHeadline: "तुमचा शिष्यवृत्ती अर्ज पूर्ण आत्मविश्वासाने सादर करा.",
    authSubheadline:
      "अर्ज भरण्यापूर्वी गहाळ कागदपत्रे, चुकीचे आर्थिक वर्ष आणि नावातील तफावत मराठी, हिन्दी किंवा इंग्रजीत तपासा.",
    authPillars: [
      {
        title: "संपूर्ण कागदपत्र पडताळणी",
        desc: "गुणपत्रिका, महाराष्ट्र अधिवास, उत्पन्नाचा दाखला, कुटुंब हमीपत्र आणि CAP वाटप पत्राची तपासणी.",
      },
      {
        title: "मूळ कागदपत्रांसोबत थेट तुलना",
        desc: "तुमच्या PDF आणि स्कॅन केलेल्या प्रती शेजारील दर्शकात पूर्ण स्पष्टतेने पहा.",
      },
      {
        title: "वैयक्तिक आणि सुरक्षित इतिहास",
        desc: "तुमचे मागील सर्व अहवाल आणि कागदपत्रे केवळ तुमच्याच खात्यात सुरक्षित राहतात.",
      },
    ],
    signInTab: "साइन इन",
    signUpTab: "नवीन खाते तयार करा",
    fullNameLabel: "पूर्ण नाव",
    fullNamePlaceholder: "तुमचे पूर्ण नाव लिहा",
    emailLabel: "ईमेल पत्ता",
    emailPlaceholder: "you@example.com",
    passwordLabel: "पासवर्ड",
    passwordPlaceholder: "किमान ४ अक्षरे",
    signInSubmit: "खात्यात प्रवेश करा",
    signUpSubmit: "खाते तयार करा आणि पुढे जा",
    authSwitchToSignUp: "खाते नाही? नवीन खाते तयार करा",
    authSwitchToSignIn: "आधीच खाते आहे? साइन इन करा",
    authErrInvalid: "कृपया वैध नाव, ईमेल आणि किमान ४ अक्षरांचा पासवर्ड टाका.",
    authErrExists: "या ईमेलवर आधीच खाते उपलब्ध आहे. कृपया साइन इन करा.",
    authErrNotFound: "या ईमेलसाठी खाते आढळले नाही. कृपया नवीन खाते तयार करा.",
    authErrWrongPassword: "चुकीचा पासवर्ड. कृपया पुन्हा प्रयत्न करा.",
    signOutBtn: "बाहेर पडा",
    navHome: "योजना",
    navVerify: "कागदपत्र तपासणी",
    navReport: "सध्याचा अहवाल",
    navHistory: "इतिहास",
    heroBadge: "महाराष्ट्र विद्यार्थी शिष्यवृत्ती सहाय्यक · शैक्षणिक वर्ष 2026-27",
    heroTitle: "अर्ज सादर करण्यापूर्वी तुमच्या शिष्यवृत्ती कागदपत्रांची खात्री करा",
    heroSubtitle:
      "तुमची MahaDBT शिष्यवृत्ती योजना निवडा, कागदपत्रे अपलोड करा आणि मराठी, हिन्दी किंवा इंग्रजीत क्रमांकित सुधारणा यादी मिळवा.",
    getStartedBtn: "सुरू करा (Get Started)",
    exploreSchemesBtn: "सर्व योजना पहा",
    heroStats: [
      { value: "६ योजना", label: "प्रमुख MahaDBT महाराष्ट्र योजना" },
      { value: "७ तपासण्या", label: "क्रमांकित मुद्देसूद अहवाल" },
      { value: "३ भाषा", label: "मराठी · हिन्दी · English" },
    ],
    directoryTitle: "महाराष्ट्र शिष्यवृत्ती योजना निवडा",
    directorySubtitle:
      "योजनेचे नाव, प्रवर्ग किंवा विभाग शोधा आणि त्या योजनेच्या नियमांनुसार तुमची कागदपत्रे तपासा.",
    searchPlaceholder: "योजना शोधा (उदा. राजर्षी शाहू, EBC, पंजाबराव वसतिगृह, OBC, SC, अल्पसंख्याक)...",
    categoryAll: "सर्व योजना",
    categoryOpenEbc: "खुला / EBC / EWS",
    categoryObc: "OBC / फ्रीशिप",
    categorySc: "SC शिष्यवृत्ती",
    categoryHostelMinority: "वसतिगृह व अल्पसंख्याक",
    incomeLimitLabel: "उत्पन्न मर्यादा",
    benefitLabel: "प्रमुख लाभ",
    docsCheckedLabel: "तपासली जाणारी कागदपत्रे",
    selectSchemeBtn: "या योजनेसाठी कागदपत्रे तपासा",
    selectedSchemeBtn: "निवडलेल्या योजनेने पुढे जा",
    changeSchemeBtn: "योजना बदला",
    noSchemesFound: "तुमच्या शोधाशी जुळणारी योजना आढळली नाही.",
    settingsBtn: "सेटिंग्ज",
    settingsTitle: "प्राधान्ये",
    themeLabel: "थीम (देखावा)",
    themeLight: "लाईट",
    themeDark: "डार्क",
    themeSystem: "सिस्टम",
    fontScaleLabel: "अक्षरांचा आकार",
    scaleNormal: "सामान्य",
    scaleComfortable: "मध्यम",
    scaleLarge: "मोठा",
    voiceSpeedLabel: "आवाज वेग",
    technicalMetaLabel: "सविस्तर माहिती",
    technicalMetaDesc: "कागदपत्रातील वाचलेले तपशील दाखवा",
    resetSettings: "मूळ सेटिंग्ज",
    chooseLanguage: "भाषा",
    welcomeBack: "स्वागत आहे,",
    activeSchemeTag: "सक्रिय शिष्यवृत्ती योजना",
    schemeName:
      "राजर्षी छत्रपती शाहू महाराज शिक्षण शुल्क शिष्यवृत्ती योजना (तंत्रशिक्षण)",
    schemeScope: "नवीन अर्ज · प्रथम वर्ष BE / B.Tech · शैक्षणिक वर्ष 2026-27",
    uploadTitle: "तुमची अर्जाची कागदपत्रे अपलोड करा",
    uploadSubtitle:
      "अर्जाचा मसुदा आणि सर्व पूरक प्रमाणपत्रे जोडा (PDF, PNG किंवा JPEG — कमाल १० फाइल्स, प्रत्येकी ५ MB).",
    dropzoneHint: "तुमच्या PDF किंवा स्कॅन फाइल्स येथे टाका किंवा डिव्हाइसमधून निवडा",
    browseFiles: "कागदपत्रे निवडा",
    sampleMenuLabel: "नमुना संच वापरा",
    loadSampleIssues: "नमुना संच — त्रुटी असलेला (६ फाइल्स)",
    loadSampleCorrected: "नमुना संच — परिपूर्ण (७ फाइल्स)",
    selectedFiles: "निवडलेली कागदपत्रे",
    previewBtn: "पहा",
    removeFile: "काढा",
    replaceFile: "बदला",
    clearAll: "सर्व काढा",
    runPreflight: "कागदपत्रे तपासा",
    runRecheck: "बदललेली कागदपत्रे पुन्हा तपासा",
    trustPanelTitle: "आम्ही कोणती कागदपत्रे व निकष तपासतो",
    trustPanelSubtitle:
      "अधिकृत योजनेच्या नियमांनुसार प्रत्येक प्रमाणपत्राची सविस्तर पडताळणी केली जाते:",
    verificationFactors: [
      {
        title: "SSC आणि HSC गुणपत्रिका",
        detail: "इयत्ता १० वी आणि १२ वीच्या स्पष्ट वाचता येणाऱ्या गुणपत्रिकांची खात्री.",
        tag: "शैक्षणिक",
      },
      {
        title: "महाराष्ट्र अधिवास प्रमाणपत्र",
        detail: "महाराष्ट्र राज्याचे रहिवासी असल्याचा वैध अधिवास (Domicile) पुरावा.",
        tag: "अधिवास",
      },
      {
        title: "उत्पन्न दाखल्याचे आर्थिक वर्ष",
        detail: "कौटुंबिक उत्पन्नाचा दाखला आर्थिक वर्ष 2025-26 चा असल्याची तपासणी.",
        tag: "कालावधी",
      },
      {
        title: "वार्षिक कौटुंबिक उत्पन्न मर्यादा",
        detail: "एकूण वार्षिक उत्पन्न ₹8,00,000 च्या मर्यादेत असल्याची पडताळणी.",
        tag: "पात्रता",
      },
      {
        title: "कुटुंब लाभार्थी हमीपत्र",
        detail: "चालू वर्षाचे हमीपत्र आणि कुटुंबातील कमाल २ लाभार्थी मर्यादा.",
        tag: "हमीपत्र",
      },
      {
        title: "CAP प्रवेश वाटप पत्र",
        detail: "केंद्रीभूत प्रवेश प्रक्रियेद्वारे (CAP) प्रवेश झाल्याचा अधिकृत पुरावा.",
        tag: "प्रवेश",
      },
      {
        title: "सर्व कागदपत्रांतील नाव सुसंगतता",
        detail: "सर्व प्रमाणपत्रांमध्ये नावातील स्पेलिंग किंवा मधल्या नावातील बदलांची तपासणी.",
        tag: "ओळख",
      },
    ],
    tabWhatWeCheck: "तपासणी घटक",
    tabDocPreview: "कागदपत्र दर्शक",
    analyzingTitle: "तुमच्या कागदपत्रांची तपासणी सुरू आहे",
    analyzingStages: [
      "फाइल्सची वैधता आणि स्वरूप तपासत आहे",
      "प्रमाणपत्रांतील मजकूर आणि पृष्ठ संदर्भ वाचत आहे",
      "योजनेचे निकष आणि तारखा पडताळत आहे",
      "तुमचा तपासणी अहवाल तयार करत आहे",
    ],
    elapsedLabel: "वेळ",
    filesCountLabel: "फाइल्स",
    errorTitle: "तपासणी पूर्ण होऊ शकली नाही",
    retryBtn: "पुन्हा प्रयत्न करा",
    backToUpload: "कागदपत्रांकडे जा",
    reportTitle: "कागदपत्र तपासणी अहवाल",
    recheckBanner:
      "सुधारित तुलना — कागदपत्रे बदलल्यानंतर आधीची आणि आताची स्थिती.",
    pendingChangesBanner:
      "तुम्ही कागदपत्रांमध्ये बदल केला आहे — नवीन अहवालासाठी पुन्हा तपासा क्लिक करा.",
    filterAll: "सर्व मुद्दे",
    summaryFix: "सुधारणा आवश्यक",
    summaryReview: "तपासणी आवश्यक",
    summaryPass: "योग्य",
    statusLabels: {
      FIX: "सुधारणा आवश्यक",
      REVIEW: "तपासा",
      PASS: "योग्य",
    },
    observedLabel: "कागदपत्रात आढळले",
    expectedLabel: "आवश्यक निकष",
    nextStepLabel: "पुढील पाऊल",
    evidenceLabel: "कागदपत्रातील पुरावा (पाहण्यासाठी क्लिक करा)",
    officialSourceLabel: "योजना नियम",
    previousStatusLabel: "आधी",
    newStatusLabel: "आता",
    inspectEvidenceBtn: "कागदपत्र पहा",
    attachMissingBtn: "कागदपत्र जोडा",
    replaceCitedBtn: "कागदपत्र बदला",
    listenSummaryBtn: "ऐका",
    stopListeningBtn: "थांबवा",
    listenCardBtn: "ऐका",
    copyChecklistBtn: "यादी कॉपी करा",
    copiedChecklistMsg: "कॉपी झाले",
    printSlipBtn: "प्रिंट करा",
    openInspectorBtn: "कागदपत्र दाखवा",
    closeInspectorBtn: "दर्शक बंद करा",
    inspectorTitle: "कागदपत्र दर्शक",
    inspectorEmpty: "कोणत्याही कागदपत्रावर किंवा पुराव्यावर क्लिक करून मूळ प्रत पहा.",
    citedQuoteLabel: "कागदपत्रातील संबंधित ओळ",
    extractedFieldsLabel: "वाचलेले तपशील",
    zoomFit: "फिट",
    zoom100: "100%",
    zoom150: "150%",
    expandWidth: "मोठे करा",
    normalWidth: "विभाजित",
    correctAndRecheckBtn: "कागदपत्रे अद्ययावत करा व पुन्हा तपासा",
    startNewRunBtn: "नवीन तपासणी",
    docsProcessedTitle: "तपासलेली कागदपत्रे",
    warningsTitle: "टीप",
    historyTitle: "तुमचा तपासणी इतिहास",
    historySubtitle: "येथे केवळ तुमच्या खात्यातून केलेल्या तपासण्या सुरक्षित ठेवल्या जातात.",
    historyEmptyTitle: "अद्याप कोणतीही मागील तपासणी नाही",
    historyEmptyDesc:
      "तुम्ही कागदपत्रांची तपासणी पूर्ण केल्यावर तुमचे अहवाल येथे दिसतील.",
    openHistoryReportBtn: "अहवाल उघडा",
    deleteHistoryBtn: "काढा",
    clearHistoryBtn: "सर्व इतिहास पुसा",
    recentChecksLabel: "अलीकडील तपासण्या",
    footerNote: "BeforeSubmit AI · मराठी, हिन्दी व इंग्रजीमध्ये शिष्यवृत्ती कागदपत्र पडताळणी",
    askAssistantBtn: "सहाय्यकाला विचारा",
    askCardBtn: "कसे दुरुस्त करावे?",
    assistantTitle: "शिष्यवृत्ती मार्गदर्शन सहाय्यक",
    assistantSubtitle: "मराठी, हिन्दी किंवा इंग्रजीत बोला किंवा टाईप करा — तुमच्या अहवालावर आधारित.",
    assistantAllChecks: "सर्व ७ तपासणी मुद्दे",
    assistantInputPlaceholder: "प्रमाणपत्र कोठून काढावे किंवा हा मुद्दा का आला ते विचारा...",
    assistantSendBtn: "पाठवा",
    assistantMicStart: "आवाजाने विचारा",
    assistantMicStop: "ऐकणे थांबवा",
    assistantListening: "ऐकत आहे... कृपया स्पष्ट बोला",
    assistantAutoSpeak: "उत्तरे ऐकवा",
    assistantGroundedBadge: "नियम इंजिनद्वारे पडताळलेले",
    assistantSuggestedLabel: "नेहमीचे प्रश्न",
    assistantReadOnlyNote:
      "हे केवळ मार्गदर्शन आहे — चॅटद्वारे तपासणी स्थिती बदलत नाही; स्थिती अद्ययावत करण्यासाठी कागदपत्रे बदला.",
    assistantThinking: "तुमचा अहवाल आणि MahaDBT नियम तपासत आहे...",
  },
  hi: {
    appName: "BeforeSubmit AI",
    tagline: "छात्रवृत्ति आवेदन पूर्व-सत्यापन",
    authHeadline: "अपना छात्रवृत्ति आवेदन पूरे आत्मविश्वास के साथ जमा करें।",
    authSubheadline:
      "आवेदन करने से पहले छूटे हुए प्रमाणपत्र, गलत वित्तीय वर्ष और नाम की भिन्नता को हिन्दी, मराठी या अंग्रेज़ी में जांचें।",
    authPillars: [
      {
        title: "प्रत्येक प्रमाणपत्र की सटीक जांच",
        desc: "अंकतालिका, महाराष्ट्र अधिवास, आय प्रमाणपत्र, परिवार वचनपत्र और CAP आवंटन की पुष्टि।",
      },
      {
        title: "साइड-बाय-साइड दस्तावेज़ समीक्षा",
        desc: "अपने अपलोड किए गए PDF और स्कैन को पूर्ण स्पष्टता के साथ सीधे रिपोर्ट के बगल में देखें।",
      },
      {
        title: "निजी और पृथक खाता इतिहास",
        desc: "आपकी सभी पिछली जांचें और दस्तावेज़ केवल आपके व्यक्तिगत खाते में सुरक्षित रहते हैं।",
      },
    ],
    signInTab: "साइन इन",
    signUpTab: "नया खाता बनाएँ",
    fullNameLabel: "पूरा नाम",
    fullNamePlaceholder: "अपना पूरा नाम दर्ज करें",
    emailLabel: "ईमेल पता",
    emailPlaceholder: "you@example.com",
    passwordLabel: "पासवर्ड",
    passwordPlaceholder: "कम से कम 4 अक्षर",
    signInSubmit: "वर्कस्पेस में प्रवेश करें",
    signUpSubmit: "खाता बनाएँ और आगे बढ़ें",
    authSwitchToSignUp: "खाता नहीं है? नया खाता बनाएँ",
    authSwitchToSignIn: "पहले से खाता है? साइन इन करें",
    authErrInvalid: "कृपया मान्य नाम, ईमेल और कम से कम 4 अक्षरों का पासवर्ड दर्ज करें।",
    authErrExists: "इस ईमेल से खाता पहले से मौजूद है। कृपया साइन इन करें।",
    authErrNotFound: "इस ईमेल का खाता नहीं मिला। एक क्लिक में नया खाता बनाएँ।",
    authErrWrongPassword: "गलत पासवर्ड। कृपया पुनः प्रयास करें।",
    signOutBtn: "साइन आउट",
    navHome: "योजनाएँ",
    navVerify: "दस्तावेज़ जांचें",
    navReport: "वर्तमान रिपोर्ट",
    navHistory: "इतिहास",
    heroBadge: "महाराष्ट्र छात्र छात्रवृत्ति सहायक · शैक्षणिक वर्ष 2026-27",
    heroTitle: "आवेदन करने से पहले अपने छात्रवृत्ति दस्तावेज़ों का सत्यापन करें",
    heroSubtitle:
      "अपनी MahaDBT छात्रवृत्ति योजना चुनें, दस्तावेज़ अपलोड करें और हिन्दी, मराठी या अंग्रेज़ी में क्रमांकित जांच रिपोर्ट प्राप्त करें।",
    getStartedBtn: "शुरू करें (Get Started)",
    exploreSchemesBtn: "योजनाएँ देखें",
    heroStats: [
      { value: "6 योजनाएँ", label: "प्रमुख MahaDBT महाराष्ट्र योजनाएँ" },
      { value: "7 जांच बिंदु", label: "क्रमांकित स्पष्ट रिपोर्ट" },
      { value: "3 भाषाएँ", label: "हिन्दी · मराठी · English" },
    ],
    directoryTitle: "महाराष्ट्र छात्रवृत्ति योजना चुनें",
    directorySubtitle:
      "योजना का नाम, श्रेणी या विभाग खोजें और आधिकारिक मानकों के अनुसार अपने दस्तावेज़ जांचें।",
    searchPlaceholder: "योजना खोजें (जैसे राजर्षि शाहू, EBC, पंजाबराव छात्रावास, OBC, SC, अल्पसंख्यक)...",
    categoryAll: "सभी योजनाएँ",
    categoryOpenEbc: "सामान्य / EBC / EWS",
    categoryObc: "OBC / फ्रीशिप",
    categorySc: "SC छात्रवृत्ति",
    categoryHostelMinority: "छात्रावास व अल्पसंख्यक",
    incomeLimitLabel: "आय सीमा",
    benefitLabel: "मुख्य लाभ",
    docsCheckedLabel: "जांचे जाने वाले दस्तावेज़",
    selectSchemeBtn: "इस योजना हेतु दस्तावेज़ जांचें",
    selectedSchemeBtn: "चयनित योजना से आगे बढ़ें",
    changeSchemeBtn: "योजना बदलें",
    noSchemesFound: "आपकी खोज से मेल खाती कोई योजना नहीं मिली।",
    settingsBtn: "सेटिंग्स",
    settingsTitle: "प्राथमिकताएँ",
    themeLabel: "थीम (दिखावट)",
    themeLight: "लाइट",
    themeDark: "डार्क",
    themeSystem: "सिस्टम",
    fontScaleLabel: "अक्षर आकार",
    scaleNormal: "सामान्य",
    scaleComfortable: "मध्यम",
    scaleLarge: "बड़ा",
    voiceSpeedLabel: "आवाज़ की गति",
    technicalMetaLabel: "विस्तृत विवरण",
    technicalMetaDesc: "दस्तावेज़ से निकाले गए फ़ील्ड्स दिखाएँ",
    resetSettings: "डिफ़ॉल्ट रीसेट करें",
    chooseLanguage: "भाषा",
    welcomeBack: "स्वागत है,",
    activeSchemeTag: "सक्रिय छात्रवृत्ति योजना",
    schemeName:
      "राजर्षि छत्रपति शाहू महाराज शिक्षण शुल्क छात्रवृत्ति योजना (तकनीकी शिक्षा)",
    schemeScope: "नया आवेदन · प्रथम वर्ष BE / B.Tech · शैक्षणिक वर्ष 2026-27",
    uploadTitle: "अपने आवेदन दस्तावेज़ अपलोड करें",
    uploadSubtitle:
      "अपना आवेदन ड्राफ्ट और सहायक प्रमाणपत्र जोड़ें (PDF, PNG या JPEG — अधिकतम 10 फ़ाइलें, प्रत्येक 5 MB)।",
    dropzoneHint: "अपनी PDF या स्कैन फ़ाइलें यहाँ छोड़ें या डिवाइस से चुनें",
    browseFiles: "दस्तावेज़ चुनें",
    sampleMenuLabel: "नमूना पैकेट आज़माएँ",
    loadSampleIssues: "नमूना पैकेट — सुधार आवश्यक (6 फ़ाइलें)",
    loadSampleCorrected: "नमूना पैकेट — पूर्ण सेट (7 फ़ाइलें)",
    selectedFiles: "चयनित दस्तावेज़",
    previewBtn: "देखें",
    removeFile: "हटाएँ",
    replaceFile: "बदलें",
    clearAll: "सभी हटाएँ",
    runPreflight: "दस्तावेज़ सत्यापित करें",
    runRecheck: "अपडेटेड दस्तावेज़ पुनः जांचें",
    trustPanelTitle: "हम किन दस्तावेज़ों और मानकों की जांच करते हैं",
    trustPanelSubtitle:
      "योजना के आधिकारिक मानकों के अनुसार प्रत्येक दस्तावेज़ का मिलान किया जाता है:",
    verificationFactors: [
      {
        title: "SSC और HSC अंकतालिका",
        detail: "कक्षा 10 और कक्षा 12 की स्पष्ट एवं पठनीय अंकतालिकाओं की पुष्टि।",
        tag: "शैक्षणिक",
      },
      {
        title: "महाराष्ट्र अधिवास प्रमाणपत्र",
        detail: "महाराष्ट्र राज्य निवास की पुष्टि करने वाला वैध Domicile प्रमाणपत्र।",
        tag: "निवास",
      },
      {
        title: "आय प्रमाणपत्र की वित्तीय अवधि",
        detail: "पारिवारिक आय प्रमाणपत्र वित्तीय वर्ष 2025-26 का होने की जांच।",
        tag: "अवधि",
      },
      {
        title: "वार्षिक पारिवारिक आय सीमा",
        detail: "कुल वार्षिक पारिवारिक आय ₹8,00,000 के भीतर होने की पुष्टि।",
        tag: "पात्रता",
      },
      {
        title: "परिवार लाभार्थी वचनपत्र",
        detail: "वर्तमान वर्ष का घोषणापत्र और परिवार में अधिकतम 2 लाभार्थी सीमा।",
        tag: "घोषणापत्र",
      },
      {
        title: "CAP प्रवेश आवंटन पत्र",
        detail: "केंद्रीकृत प्रवेश प्रक्रिया (CAP) के माध्यम से प्रवेश का प्रमाण।",
        tag: "प्रवेश",
      },
      {
        title: "सभी दस्तावेज़ों में नाम की एकरूपता",
        detail: "सभी प्रमाणपत्रों में नाम की स्पेलिंग या मध्य नाम के अंतर की पहचान।",
        tag: "पहचान",
      },
    ],
    tabWhatWeCheck: "जांच मानक",
    tabDocPreview: "दस्तावेज़ दर्शक",
    analyzingTitle: "दस्तावेज़ों का सत्यापन हो रहा है",
    analyzingStages: [
      "फ़ाइल प्रारूप और स्पष्टता की जांच",
      "प्रमाणपत्रों से विवरण और पृष्ठ संदर्भ पढ़ना",
      "पात्रता मानकों और तिथियों का मिलान",
      "आपकी सत्यापन रिपोर्ट तैयार करना",
    ],
    elapsedLabel: "समय",
    filesCountLabel: "फ़ाइलें",
    errorTitle: "सत्यापन पूरा नहीं हो सका",
    retryBtn: "पुनः प्रयास करें",
    backToUpload: "दस्तावेज़ों पर लौटें",
    reportTitle: "सत्यापन रिपोर्ट",
    recheckBanner:
      "अपडेटेड तुलना — दस्तावेज़ बदलने के बाद पिछली बनाम वर्तमान स्थिति।",
    pendingChangesBanner:
      "आपने दस्तावेज़ अपडेट किए हैं — नई रिपोर्ट के लिए पुनः जांचें पर क्लिक करें।",
    filterAll: "सभी बिंदु",
    summaryFix: "सुधार आवश्यक",
    summaryReview: "समीक्षा आवश्यक",
    summaryPass: "सत्यापित",
    statusLabels: {
      FIX: "सुधार आवश्यक",
      REVIEW: "समीक्षा",
      PASS: "सत्यापित",
    },
    observedLabel: "दस्तावेज़ में पाया गया",
    expectedLabel: "आवश्यक मानक",
    nextStepLabel: "अगला कदम",
    evidenceLabel: "दस्तावेज़ प्रमाण (देखने के लिए क्लिक करें)",
    officialSourceLabel: "योजना दिशानिर्देश",
    previousStatusLabel: "पहले",
    newStatusLabel: "अब",
    inspectEvidenceBtn: "दस्तावेज़ देखें",
    attachMissingBtn: "दस्तावेज़ जोड़ें",
    replaceCitedBtn: "दस्तावेज़ बदलें",
    listenSummaryBtn: "सुनें",
    stopListeningBtn: "रोकें",
    listenCardBtn: "सुनें",
    copyChecklistBtn: "सूची कॉपी करें",
    copiedChecklistMsg: "कॉपी हो गया",
    printSlipBtn: "प्रिंट करें",
    openInspectorBtn: "दस्तावेज़ दिखाएँ",
    closeInspectorBtn: "दर्शक बंद करें",
    inspectorTitle: "दस्तावेज़ दर्शक",
    inspectorEmpty: "किसी भी दस्तावेज़ या प्रमाण पर क्लिक करके मूल प्रति स्पष्ट रूप से देखें।",
    citedQuoteLabel: "दस्तावेज़ से संबंधित पंक्ति",
    extractedFieldsLabel: "निकाले गए विवरण",
    zoomFit: "फ़िट",
    zoom100: "100%",
    zoom150: "150%",
    expandWidth: "बड़ा करें",
    normalWidth: "विभाजित",
    correctAndRecheckBtn: "दस्तावेज़ अपडेट करें और पुनः जांचें",
    startNewRunBtn: "नई जांच",
    docsProcessedTitle: "जांचे गए दस्तावेज़",
    warningsTitle: "सूचना",
    historyTitle: "आपका सत्यापन इतिहास",
    historySubtitle: "यहाँ केवल आपके खाते से की गई जांचें और दस्तावेज़ सुरक्षित रहते हैं।",
    historyEmptyTitle: "अभी तक कोई पिछली जांच नहीं",
    historyEmptyDesc:
      "जब आप दस्तावेज़ सत्यापित करेंगे, तो आपकी सभी रिपोर्ट यहाँ दिखाई देंगी।",
    openHistoryReportBtn: "रिपोर्ट खोलें",
    deleteHistoryBtn: "हटाएँ",
    clearHistoryBtn: "पूरा इतिहास साफ़ करें",
    recentChecksLabel: "हाल की जांचें",
    footerNote: "BeforeSubmit AI · हिन्दी, मराठी और अंग्रेज़ी में छात्रवृत्ति दस्तावेज़ सत्यापन",
    askAssistantBtn: "सहायक से पूछें",
    askCardBtn: "कैसे सुधारें?",
    assistantTitle: "छात्रवृत्ति मार्गदर्शन सहायक",
    assistantSubtitle: "हिन्दी, मराठी या अंग्रेज़ी में बोलें या लिखें — आपकी रिपोर्ट पर आधारित।",
    assistantAllChecks: "सभी 7 जांच बिंदु",
    assistantInputPlaceholder: "पूछें कि यह बिंदु क्यों चिह्नित हुआ या प्रमाणपत्र कहाँ से बनवाएँ...",
    assistantSendBtn: "भेजें",
    assistantMicStart: "बोलकर पूछें",
    assistantMicStop: "सुनना रोकें",
    assistantListening: "सुन रहा हूँ... कृपया स्पष्ट बोलें",
    assistantAutoSpeak: "उत्तर सुनाएँ",
    assistantGroundedBadge: "नियम इंजन से सत्यापित",
    assistantSuggestedLabel: "सुझाए गए प्रश्न",
    assistantReadOnlyNote:
      "यह केवल मार्गदर्शन है — चैट से जांच स्थिति नहीं बदलती; स्थिति अपडेट करने हेतु दस्तावेज़ बदलें।",
    assistantThinking: "आपकी रिपोर्ट और MahaDBT नियम जांचे जा रहे हैं...",
  },
};
