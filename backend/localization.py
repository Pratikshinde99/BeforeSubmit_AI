from __future__ import annotations

import os
from datetime import date
from typing import Optional

from pydantic import BaseModel, Field

from backend.academic_year import get_current_academic_cycle
from backend.schemas import CheckID, CheckStatus, Finding, LanguageCode, LocalizedItem

_INITIAL_CYCLE = get_current_academic_cycle()

DISCLAIMERS: dict[LanguageCode, str] = {
    LanguageCode.EN: (
        f"Pre-submission verification guidance for Academic Year {_INITIAL_CYCLE['academic_year']}. "
        "Review flagged items against official MahaDBT guidelines before submitting your final application."
    ),
    LanguageCode.MR: (
        f"शैक्षणिक वर्ष {_INITIAL_CYCLE['academic_year']} साठी अर्ज सादर करण्यापूर्वीचे तपासणी मार्गदर्शन. "
        "अंतिम अर्ज सादर करण्यापूर्वी चिन्हांकित मुद्दे अधिकृत MahaDBT नियमांनुसार तपासा."
    ),
    LanguageCode.HI: (
        f"शैक्षणिक वर्ष {_INITIAL_CYCLE['academic_year']} के लिए आवेदन-पूर्व सत्यापन मार्गदर्शन। "
        "अंतिम आवेदन जमा करने से पहले चिह्नित बिंदुओं का आधिकारिक MahaDBT दिशानिर्देशों से मिलान करें।"
    ),
}


def get_disclaimer(language: LanguageCode, reference_date: Optional[date] = None) -> str:
    """Return the localized advisory disclaimer for the active academic year."""
    ay = get_current_academic_cycle(reference_date)["academic_year"]
    if language == LanguageCode.MR:
        return (
            f"शैक्षणिक वर्ष {ay} साठी अर्ज सादर करण्यापूर्वीचे तपासणी मार्गदर्शन. "
            "अंतिम अर्ज सादर करण्यापूर्वी चिन्हांकित मुद्दे अधिकृत MahaDBT नियमांनुसार तपासा."
        )
    if language == LanguageCode.HI:
        return (
            f"शैक्षणिक वर्ष {ay} के लिए आवेदन-पूर्व सत्यापन मार्गदर्शन। "
            "अंतिम आवेदन जमा करने से पहले चिह्नित बिंदुओं का आधिकारिक MahaDBT दिशानिर्देशों से मिलान करें।"
        )
    return (
        f"Pre-submission verification guidance for Academic Year {ay}. "
        "Review flagged items against official MahaDBT guidelines before submitting your final application."
    )

TITLES: dict[LanguageCode, dict[CheckID, str]] = {
    LanguageCode.EN: {
        CheckID.SSC_HSC: "SSC & HSC Marksheets",
        CheckID.DOMICILE: "Maharashtra Domicile Evidence",
        CheckID.INCOME_PERIOD: "Income Certificate Financial Year",
        CheckID.INCOME_LIMIT: "Annual Family Income Limit",
        CheckID.FAMILY_UNDERTAKING: "Family Beneficiary Undertaking",
        CheckID.CAP_REQUIRED: "CAP Admission Evidence",
        CheckID.NAME_VARIATION: "Applicant Name Consistency",
    },
    LanguageCode.MR: {
        CheckID.SSC_HSC: "SSC आणि HSC गुणपत्रिका",
        CheckID.DOMICILE: "महाराष्ट्र अधिवास (Domicile) पुरावा",
        CheckID.INCOME_PERIOD: "उत्पन्नाच्या दाखल्याचे आर्थिक वर्ष",
        CheckID.INCOME_LIMIT: "वार्षिक कौटुंबिक उत्पन्न मर्यादा",
        CheckID.FAMILY_UNDERTAKING: "कुटुंब लाभार्थी हमीपत्र",
        CheckID.CAP_REQUIRED: "CAP प्रवेश पुरावा",
        CheckID.NAME_VARIATION: "अर्जदाराच्या नावातील सुसंगतता",
    },
    LanguageCode.HI: {
        CheckID.SSC_HSC: "SSC और HSC अंकतालिका",
        CheckID.DOMICILE: "महाराष्ट्र अधिवास (Domicile) प्रमाण",
        CheckID.INCOME_PERIOD: "आय प्रमाणपत्र वित्तीय वर्ष",
        CheckID.INCOME_LIMIT: "वार्षिक पारिवारिक आय सीमा",
        CheckID.FAMILY_UNDERTAKING: "परिवार लाभार्थी वचनपत्र",
        CheckID.CAP_REQUIRED: "CAP प्रवेश प्रमाण",
        CheckID.NAME_VARIATION: "आवेदक के नाम की एकरूपता",
    },
}

STATIC_TEMPLATES: dict[LanguageCode, dict[str, tuple[str, str]]] = {
    LanguageCode.EN: {
        "pass_ssc_hsc": (
            "Both SSC (Class 10) and HSC (Class 12) marksheets were found and read clearly.",
            "No action needed for this check.",
        ),
        "fix_ssc_hsc": (
            "SSC and/or HSC marksheet is missing from your uploaded files. Fresh first-year BE applicants require marksheets from SSC onward.",
            "Upload clear PDF or image copies of both your SSC and HSC marksheets.",
        ),
        "review_ssc_hsc": (
            "SSC/HSC marksheet presence could not be safely confirmed because a file was unreadable or duplicated.",
            "Check your uploaded marksheets and upload a clear single copy of each.",
        ),
        "pass_domicile": (
            "Domicile evidence specifies Maharashtra as required.",
            "No action needed for this check.",
        ),
        "fix_domicile": (
            "Supporting Maharashtra domicile evidence is missing or indicates another state.",
            "Upload valid Maharashtra domicile evidence matching your application.",
        ),
        "review_domicile": (
            "Domicile evidence was unclear, duplicated, or could not be read reliably.",
            "Inspect the domicile document and upload a clear, readable Maharashtra domicile record.",
        ),
        "pass_income_period": (
            "Family income certificate matches the required financial year (FY 2025-26 for AY 2026-27).",
            "No action needed for this check.",
        ),
        "fix_income_period": (
            "The uploaded income certificate is missing or covers an outdated financial year instead of FY 2025-26.",
            "Upload a valid FY 2025-26 family income certificate for Academic Year 2026-27.",
        ),
        "review_income_period": (
            "The financial year on the income record could not be confirmed due to unclear or conflicting text.",
            "Verify the financial year printed on your income document and upload a clearer copy.",
        ),
        "pass_income_limit": (
            "Extracted annual family income is within the selected scheme's income ceiling.",
            "No action needed for this amount check.",
        ),
        "fix_income_limit": (
            "Extracted annual family income exceeds the selected scheme's income ceiling.",
            "Verify the annual income figure on your certificate or consider an eligible freeship scheme.",
        ),
        "review_income_limit": (
            "Annual family income could not be verified because the income document is missing or the amount is unreadable.",
            "Upload a readable income record showing the annual family income in INR.",
        ),
        "pass_family_undertaking": (
            "Current-year (2026-27) family undertaking declares at most 2 beneficiaries.",
            "No action needed for this check.",
        ),
        "fix_family_undertaking": (
            "Family beneficiary undertaking is missing, covers the wrong academic year, or declares more than 2 beneficiaries.",
            "Upload a current-year (2026-27) family undertaking declaring no more than two beneficiaries.",
        ),
        "review_family_undertaking": (
            "Beneficiary count or academic year in the family undertaking is unclear or conflicting.",
            "Review the undertaking to ensure the academic year and beneficiary count (<= 2) are clearly readable.",
        ),
        "pass_cap_required": (
            "Supporting CAP admission evidence is present and confirms the CAP route.",
            "No action needed for this check.",
        ),
        "fix_cap_required": (
            "CAP admission evidence is missing (stating CAP in the draft alone is not sufficient) or indicates a non-CAP route.",
            "Obtain and upload supporting CAP-related admission allotment/admission evidence.",
        ),
        "review_cap_required": (
            "CAP admission evidence could not be conclusively verified from the uploaded files.",
            "Upload a clear copy of your CAP admission confirmation showing the admission route.",
        ),
        "pass_name_variation": (
            "Applicant name is consistent across all readable documents.",
            "No action needed for this check.",
        ),
        "review_name_variation": (
            "A name variation (such as an abbreviated middle name) was noticed across documents. This is a manual review item, not a fraud flag or automatic rejection.",
            "Verify that all name variants belong to the same applicant and, if needed, provide a record with the consistent full name.",
        ),
    },
    LanguageCode.MR: {
        "pass_ssc_hsc": (
            "SSC (इयत्ता १० वी) आणि HSC (इयत्ता १२ वी) दोन्ही गुणपत्रिका स्पष्टपणे आढळल्या आहेत.",
            "या तपासणीसाठी कोणतीही कार्यवाही आवश्यक नाही.",
        ),
        "fix_ssc_hsc": (
            "अपलोड केलेल्या फाइल्समध्ये SSC आणि/किंवा HSC गुणपत्रिका गहाळ आहे. प्रथम वर्ष BE अर्जासाठी SSC पासूनच्या गुणपत्रिका आवश्यक आहेत.",
            "SSC आणि HSC दोन्ही गुणपत्रिकांच्या स्पष्ट PDF किंवा प्रतिमा प्रती अपलोड करा.",
        ),
        "review_ssc_hsc": (
            "फाइल वाचता न आल्यामुळे किंवा एकापेक्षा जास्त प्रतींमुळे SSC/HSC गुणपत्रिकांची खात्री करता आली नाही.",
            "अपलोड केलेल्या गुणपत्रिका तपासा आणि प्रत्येकाची एक स्पष्ट प्रत अपलोड करा.",
        ),
        "pass_domicile": (
            "अधिवास (Domicile) पुराव्यात महाराष्ट्र राज्याचा स्पष्ट उल्लेख आहे.",
            "या तपासणीसाठी कोणतीही कार्यवाही आवश्यक नाही.",
        ),
        "fix_domicile": (
            "महाराष्ट्र अधिवास पुरावा गहाळ आहे किंवा त्यात दुसऱ्या राज्याचा उल्लेख आहे.",
            "अर्जाशी सुसंगत असा वैध महाराष्ट्र अधिवास पुरावा अपलोड करा.",
        ),
        "review_domicile": (
            "अधिवास पुरावा अस्पष्ट, दुहेरी किंवा वाचण्यायोग्य नाही.",
            "अधिवास कागदपत्र तपासून स्पष्ट वाचता येणारी प्रत अपलोड करा.",
        ),
        "pass_income_period": (
            "कौटुंबिक उत्पन्नाचा दाखला आवश्यक आर्थिक वर्षाशी (AY 2026-27 साठी FY 2025-26) सुसंगत आहे.",
            "या तपासणीसाठी कोणतीही कार्यवाही आवश्यक नाही.",
        ),
        "fix_income_period": (
            "उत्पन्नाचा पुरावा गहाळ आहे किंवा त्यात FY 2025-26 ऐवजी वेगळे आर्थिक वर्ष (उदा. 2024-25) नमूद आहे.",
            "संबंधित मागील वर्षाचा (FY 2025-26) कौटुंबिक उत्पन्नाचा पुरावा अपलोड करा.",
        ),
        "review_income_period": (
            "अस्पष्ट किंवा परस्परविरोधी माहितीमुळे उत्पन्नाच्या दाखल्याचे आर्थिक वर्ष निश्चित करता आले नाही.",
            "उत्पन्नाच्या कागदपत्रावरील आर्थिक वर्ष तपासा आणि स्पष्ट प्रत अपलोड करा.",
        ),
        "pass_income_limit": (
            "कौटुंबिक वार्षिक उत्पन्न निवडलेल्या योजनेच्या उत्पन्न मर्यादेत आहे.",
            "उत्पन्न मर्यादेबाबत कोणतीही कार्यवाही आवश्यक नाही.",
        ),
        "fix_income_limit": (
            "कौटुंबिक वार्षिक उत्पन्न निवडलेल्या योजनेच्या मर्यादेपेक्षा जास्त आहे.",
            "उत्पन्नाच्या दाखल्यावरील वार्षिक उत्पन्नाची रक्कम आणि योजनेची मर्यादा तपासा.",
        ),
        "review_income_limit": (
            "उत्पन्नाचा दाखला गहाळ असल्यामुळे किंवा रक्कम वाचता न आल्यामुळे वार्षिक उत्पन्नाची पडताळणी होऊ शकली नाही.",
            "INR मधील वार्षिक कौटुंबिक उत्पन्न स्पष्ट दिसणारा दाखला अपलोड करा.",
        ),
        "pass_family_undertaking": (
            "चालू वर्षाच्या (2026-27) कुटुंब हमीपत्रात जास्तीत जास्त २ लाभार्थी घोषित केले आहेत.",
            "या तपासणीसाठी कोणतीही कार्यवाही आवश्यक नाही.",
        ),
        "fix_family_undertaking": (
            "कुटुंब लाभार्थी हमीपत्र गहाळ आहे, चुकीच्या वर्षाचे आहे, किंवा त्यात २ पेक्षा जास्त लाभार्थी नमूद आहेत.",
            "जास्तीत जास्त दोन लाभार्थी असलेले चालू वर्षाचे (2026-27) कुटुंब हमीपत्र अपलोड करा.",
        ),
        "review_family_undertaking": (
            "हमीपत्रातील लाभार्थी संख्या किंवा शैक्षणिक वर्ष अस्पष्ट आहे.",
            "हमीपत्रात शैक्षणिक वर्ष आणि लाभार्थी संख्या (<= २) स्पष्ट वाचता येते का ते तपासा.",
        ),
        "pass_cap_required": (
            "CAP प्रवेशाचा पूरक पुरावा उपलब्ध असून CAP मार्ग निश्चित झाला आहे.",
            "या तपासणीसाठी कोणतीही कार्यवाही आवश्यक नाही.",
        ),
        "fix_cap_required": (
            "CAP प्रवेशाचा पूरक पुरावा गहाळ आहे (केवळ अर्जाच्या मसुद्यातील उल्लेख पुरेसा नाही) किंवा प्रवेश मार्ग CAP नाही.",
            "CAP प्रवेश वाटप / प्रवेशाचा अधिकृत पूरक पुरावा अपलोड करा.",
        ),
        "review_cap_required": (
            "अपलोड केलेल्या फाइल्समधून CAP प्रवेशाची खात्रीशीर पडताळणी होऊ शकली नाही.",
            "प्रवेश मार्ग स्पष्ट दिसणारा CAP प्रवेश पुरावा अपलोड करा.",
        ),
        "pass_name_variation": (
            "सर्व वाचण्यायोग्य कागदपत्रांमध्ये अर्जदाराचे नाव सुसंगत आहे.",
            "या तपासणीसाठी कोणतीही कार्यवाही आवश्यक नाही.",
        ),
        "review_name_variation": (
            "कागदपत्रांमध्ये नावातील किरकोळ फरक (उदा. मधल्या नावाचे संक्षिप्त रूप) आढळला आहे. ही केवळ मानवी तपासणीची सूचना आहे; हा फसवणुकीचा आरोप किंवा थेट नाकारण्याचा निर्णय नाही.",
            "सर्व नावे एकाच अर्जदाराची आहेत याची खात्री करा आणि शक्य असल्यास संपूर्ण नाव असलेला पुरावा द्या.",
        ),
    },
    LanguageCode.HI: {
        "pass_ssc_hsc": (
            "SSC (कक्षा 10) और HSC (कक्षा 12) दोनों अंकतालिकाएं स्पष्ट रूप से प्राप्त और पढ़ी गई हैं।",
            "इस जांच के लिए किसी कार्रवाई की आवश्यकता नहीं है।",
        ),
        "fix_ssc_hsc": (
            "अपलोड की गई फ़ाइलों में SSC और/या HSC अंकतालिका अनुपस्थित है। प्रथम वर्ष BE आवेदन के लिए SSC से आगे की अंकतालिकाएं आवश्यक हैं।",
            "SSC और HSC दोनों अंकतालिकाओं की स्पष्ट PDF या छवि प्रतियां अपलोड करें।",
        ),
        "review_ssc_hsc": (
            "फ़ाइल स्पष्ट न होने या एक से अधिक प्रतियों के कारण SSC/HSC अंकतालिकाओं की पुष्टि नहीं हो सकी।",
            "अपलोड की गई अंकतालिकाओं की जांच करें और प्रत्येक की एक स्पष्ट प्रति अपलोड करें।",
        ),
        "pass_domicile": (
            "अधिवास (Domicile) प्रमाण में महाराष्ट्र राज्य स्पष्ट रूप से दर्ज है।",
            "इस जांच के लिए किसी कार्रवाई की आवश्यकता नहीं है।",
        ),
        "fix_domicile": (
            "महाराष्ट्र अधिवास प्रमाण अनुपस्थित है या किसी अन्य राज्य का उल्लेख करता है।",
            "आवेदन के अनुरूप वैध महाराष्ट्र अधिवास प्रमाण अपलोड करें।",
        ),
        "review_domicile": (
            "अधिवास प्रमाण अस्पष्ट, डुप्लिकेट या पढ़ने योग्य नहीं है।",
            "अधिवास दस्तावेज़ जांचें और स्पष्ट पढ़ने योग्य प्रति अपलोड करें।",
        ),
        "pass_income_period": (
            "पारिवारिक आय प्रमाणपत्र आवश्यक वित्तीय वर्ष (AY 2026-27 के लिए FY 2025-26) से मेल खाता है।",
            "इस जांच के लिए कोई कार्रवाई आवश्यक नहीं है।",
        ),
        "fix_income_period": (
            "आय प्रमाण अनुपस्थित है या इसमें FY 2025-26 के बजाय किसी अन्य वित्तीय वर्ष (जैसे 2024-25) का उल्लेख है।",
            "संबंधित पिछले वर्ष (FY 2025-26) का पारिवारिक आय प्रमाण अपलोड करें।",
        ),
        "review_income_period": (
            "अस्पष्ट या परस्पर विरोधी विवरण के कारण आय प्रमाणपत्र के वित्तीय वर्ष की पुष्टि नहीं हो सकी।",
            "आय दस्तावेज़ पर मुद्रित वित्तीय वर्ष जांचें और स्पष्ट प्रति अपलोड करें।",
        ),
        "pass_income_limit": (
            "वार्षिक पारिवारिक आय चुनी गई योजना की आय सीमा के भीतर है।",
            "इस आय सीमा जांच के लिए किसी कार्रवाई की आवश्यकता नहीं है।",
        ),
        "fix_income_limit": (
            "वार्षिक पारिवारिक आय चुनी गई योजना की आय सीमा से अधिक है।",
            "प्रमाणपत्र पर दर्ज वार्षिक आय और योजना की सीमा की जांच करें।",
        ),
        "review_income_limit": (
            "आय दस्तावेज़ अनुपस्थित होने या राशि स्पष्ट न होने के कारण वार्षिक आय की पुष्टि नहीं हो सकी।",
            "INR में वार्षिक पारिवारिक आय दर्शाने वाला स्पष्ट दस्तावेज़ अपलोड करें।",
        ),
        "pass_family_undertaking": (
            "वर्तमान वर्ष (2026-27) के परिवार वचनपत्र में अधिकतम 2 लाभार्थी घोषित किए गए हैं।",
            "इस जांच के लिए किसी कार्रवाई की आवश्यकता नहीं है।",
        ),
        "fix_family_undertaking": (
            "परिवार लाभार्थी वचनपत्र अनुपस्थित है, गलत शैक्षणिक वर्ष का है, या इसमें 2 से अधिक लाभार्थी घोषित हैं।",
            "अधिकतम दो लाभार्थियों वाला वर्तमान वर्ष (2026-27) का परिवार वचनपत्र अपलोड करें।",
        ),
        "review_family_undertaking": (
            "वचनपत्र में लाभार्थियों की संख्या या शैक्षणिक वर्ष अस्पष्ट है।",
            "वचनपत्र जांचें कि शैक्षणिक वर्ष और लाभार्थी संख्या (<= 2) स्पष्ट रूप से पढ़ने योग्य हैं।",
        ),
        "pass_cap_required": (
            "सहायक CAP प्रवेश प्रमाण उपलब्ध है और CAP मार्ग की पुष्टि करता है।",
            "इस जांच के लिए किसी कार्रवाई की आवश्यकता नहीं है।",
        ),
        "fix_cap_required": (
            "CAP प्रवेश का सहायक प्रमाण अनुपस्थित है (केवल ड्राफ्ट में उल्लेख पर्याप्त नहीं है) या प्रवेश मार्ग CAP नहीं है।",
            "CAP प्रवेश आवंटन / प्रवेश का सहायक प्रमाण प्राप्त कर अपलोड करें।",
        ),
        "review_cap_required": (
            "अपलोड की गई फ़ाइलों से CAP प्रवेश की निर्णायक पुष्टि नहीं हो सकी।",
            "प्रवेश मार्ग स्पष्ट दिखाने वाला CAP प्रवेश प्रमाण अपलोड करें।",
        ),
        "pass_name_variation": (
            "सभी पढ़ने योग्य दस्तावेज़ों में आवेदक का नाम एक समान है।",
            "इस जांच के लिए किसी कार्रवाई की आवश्यकता नहीं है।",
        ),
        "review_name_variation": (
            "दस्तावेज़ों में नाम का अंतर (जैसे मध्य नाम का संक्षिप्त रूप) देखा गया है। यह केवल मैनुअल समीक्षा के लिए है, न कि धोखाधड़ी का आरोप या स्वतः अस्वीकृति।",
            "पुष्टि करें कि सभी नाम एक ही आवेदक के हैं और आवश्यकता हो तो समान पूर्ण नाम वाला दस्तावेज़ अपलोड करें।",
        ),
    },
}


class GeminiLocalizedEntry(BaseModel):
    check_id: CheckID
    title: str
    explanation: str
    action: str


class GeminiLocalizedReport(BaseModel):
    items: list[GeminiLocalizedEntry] = Field(default_factory=list)


def _apply_active_cycle_text(text: str, reference_date: Optional[date] = None) -> str:
    """Replace template baseline years with the active academic/financial year cycle."""
    cycle = get_current_academic_cycle(reference_date)
    return (
        text.replace("2025-26", cycle["previous_financial_year"])
        .replace("2026-27", cycle["academic_year"])
    )


def build_static_localized_items(
    findings: list[Finding],
    language: LanguageCode,
    reference_date: Optional[date] = None,
) -> list[LocalizedItem]:
    """Build deterministic localized copy from reviewed templates."""
    lang_titles = TITLES[language]
    lang_templates = STATIC_TEMPLATES[language]
    items: list[LocalizedItem] = []

    for f in findings:
        title = lang_titles.get(f.check_id, f.check_id.value)
        tpl = lang_templates.get(f.action_key)
        if tpl is not None:
            explanation = _apply_active_cycle_text(tpl[0], reference_date)
            action = _apply_active_cycle_text(tpl[1], reference_date)
        else:
            explanation = f.observed
            action = f.expected
        # Append concise observed detail when English or for dynamic values like INR/year/name variants
        if f.status != CheckStatus.PASS and f.observed:
            if language == LanguageCode.EN:
                explanation = f"{f.observed} {explanation}".strip()
            else:
                explanation = f"{explanation} ({f.observed})"
        items.append(
            LocalizedItem(
                check_id=f.check_id,
                title=title,
                explanation=explanation,
                action=action,
            )
        )
    return items


def localize_findings(
    findings: list[Finding],
    language: LanguageCode,
    use_gemini: bool = False,
    model_name: Optional[str] = None,
) -> tuple[list[LocalizedItem], list[str]]:
    """
    Produce localized explanations for fixed findings without ever modifying check IDs or statuses.
    Falls back cleanly to reviewed static templates if Gemini is disabled or fails.
    """
    static_items = build_static_localized_items(findings, language)
    warnings: list[str] = []

    if not use_gemini:
        return static_items, warnings

    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        return static_items, warnings

    target_model = model_name or os.getenv("GEMINI_MODEL", "gemini-4-hydrogen")
    lang_label = {
        LanguageCode.EN: "English",
        LanguageCode.MR: "Marathi (Devanagari script)",
        LanguageCode.HI: "Hindi (Devanagari script)",
    }[language]

    sanitized_payload = [
        {
            "check_id": f.check_id.value,
            "status": f.status.value,
            "observed": f.observed,
            "expected": f.expected,
        }
        for f in findings
    ]

    prompt = (
        f"Translate and explain these 7 preflight check findings in clear, polite, citizen-friendly {lang_label}.\n"
        "Strict rules:\n"
        "1. Keep the exact check_id values and order.\n"
        "2. Do NOT change, soften, or contradict the status (PASS/FIX/REVIEW).\n"
        "3. Do NOT invent new eligibility rules, scholarship approval odds, or fraud accusations.\n"
        "4. For NAME_VARIATION in REVIEW status, clearly note it is a manual review item, never fraud.\n"
        "5. Keep each explanation and action concise (1-2 sentences).\n\n"
        f"Findings JSON:\n{sanitized_payload}"
    )

    try:
        from google import genai
        from google.genai import types

        client = genai.Client(api_key=api_key)
        raw_text: Optional[str] = None
        # Prefer stateless Interactions API (store=False) if available and supports response_format,
        # otherwise use generate_content (also stateless single-call).
        try:
            response = client.models.generate_content(
                model=target_model,
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=GeminiLocalizedReport,
                    temperature=0.1,
                ),
            )
            raw_text = response.text
        except Exception as exc:
            warnings.append(f"Gemini localization fallback used ({type(exc).__name__}).")
            return static_items, warnings

        if not raw_text:
            warnings.append("Gemini localization returned empty output; static templates used.")
            return static_items, warnings

        parsed = GeminiLocalizedReport.model_validate_json(raw_text)
        by_id = {item.check_id: item for item in parsed.items}
        expected_ids = [f.check_id for f in findings]
        if set(by_id.keys()) != set(expected_ids):
            warnings.append("Gemini localization mismatched check IDs; static templates used.")
            return static_items, warnings

        validated_items = [
            LocalizedItem(
                check_id=cid,
                title=by_id[cid].title.strip() or TITLES[language][cid],
                explanation=by_id[cid].explanation.strip(),
                action=by_id[cid].action.strip(),
            )
            for cid in expected_ids
        ]
        return validated_items, warnings
    except Exception as exc:
        warnings.append(f"Gemini localization fallback used ({type(exc).__name__}).")
        return static_items, warnings
