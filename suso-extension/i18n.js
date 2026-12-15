const STRINGS = {
  en: {
    emailScan: "Email phishing scan", backendUrl: "Backend URL", save: "Save",
    scanEmail: "Scan this email", clickGuard: "Click Guard",
    guardDescription: "Warns before you open links flagged by the analysis.",
    enableGuard: "Enable Click Guard", statusLow: "LOW", statusMedium: "MEDIUM",
    statusHigh: "HIGH", statusCritical: "CRITICAL", topReasons: "Top reasons",
    language: "Language", preferences: "Language and explanation settings", clickGuardSettings: "Click Guard settings",
    severityLabel: "Severity", plainOn: "Plain language: ON", plainOff: "Plain language: OFF",
    flaggedLinks: "flagged links in this email", noSummary: "No summary was provided.",
    noReasons: "No specific risk reasons were reported.", noFindings: "No findings were reported.",
    urls: "URL findings", content: "Content findings", authentication: "Authentication",
    routing: "Routing", original: "Backend details", evidence: "Evidence",
    redirectStatus: "Redirect status", simpleWords: "In simple words", what: "What it can mean",
    todo: "What you can do", languageEnglish: "English", languageHindi: "हिन्दी",
    saved: "Backend URL saved.", invalidUrl: "Enter a valid backend URL.",
    backendCredential: "Use an HTTP or HTTPS backend URL without embedded credentials.",
    permissionDenied: "Permission for this backend was not granted.",
    backendUnreadable: "Backend returned an unreadable response", backendRequestFailed: "Request failed",
    invalidResponse: "Backend returned an invalid analysis response.",
    backendUnavailable: "Could not reach the SuSo Shield backend.",
    reading: "Reading the open email…", analyzing: "Analyzing email…", complete: "Analysis complete.",
    couldNotFindTab: "Could not find the active tab.",
    openWebmail: "Open Gmail or Outlook Web and select an email first.",
    openEmail: "Open an email message first, then try again.",
    couldNotRead: "Could not read this email. Try opening it again.",
    analysisFailed: "The analysis request failed.", couldNotScan: "Could not scan this email.",
    warningTitle: "SuSo Shield: this link was flagged", dialogLabel: "SuSo Shield link warning",
    linkTextShows: "Link text shows:", linkGoesTo: "Link actually goes to:",
    goBack: "Go back", continueAnyway: "Continue anyway", copyLink: "Copy link",
    languageMarathi: "मराठी", rememberSenders: "Remember senders on this device",
    rememberSendersNote: "Stores only sender addresses and past risk levels, on this device only.",
    senderHistory: "Sender history (context only, not part of the risk score)",
    memoryFirst: "First time you have scanned mail from this sender in this browser.",
    memoryEarlier: "You have scanned {n} earlier email(s) from this sender in this browser.",
    memoryBreakdown: "Earlier results: {levels}", memoryPriorHigh: "An earlier email from this sender was rated {levels}.",
    memoryLimit: "Based only on scans done in this browser. Sender names and addresses in emails can be forged.",
    forgetSender: "Forget this sender", clearSenderHistory: "Clear sender history", confirmClear: "Clear all sender history?",
    confirmClearYes: "Confirm clear", cancel: "Cancel", reportThis: "Report this", reportTitle: "Report summary",
    includeSender: "Include sender address", includeSubject: "Include subject", includeUrls: "Include flagged URLs (defanged)",
    includeEvidence: "Include evidence quotes", includeAnalysisId: "Include Analysis ID", copySummary: "Copy summary",
    emailIT: "Email to IT team", itEmailLabel: "IT team email address", addItEmail: "Add an IT email address to enable this.",
    invalidItEmail: "Enter a valid email address.", copied: "Copied", truncated: "Email draft shortened; use Copy summary for the full text.",
    officialChannels: "Official reporting channels", copy: "Copy", open: "Open", safetyTip: "If you lost money, call 1930 immediately and contact your bank.",
    close: "Close", copyFailed: "Could not copy. Select and copy the preview text.", openFailed: "Could not open the requested page."
  },
  hi: {
    emailScan: "ईमेल फ़िशिंग स्कैन", backendUrl: "बैकएंड URL", save: "सेव करें",
    scanEmail: "इस ईमेल को स्कैन करें", clickGuard: "क्लिक गार्ड",
    guardDescription: "विश्लेषण में चिह्नित link खोलने से पहले चेतावनी देता है।",
    enableGuard: "क्लिक गार्ड चालू करें", statusLow: "LOW", statusMedium: "MEDIUM",
    statusHigh: "HIGH", statusCritical: "CRITICAL", topReasons: "मुख्य कारण",
    language: "भाषा", preferences: "भाषा और आसान जानकारी की सेटिंग", clickGuardSettings: "क्लिक गार्ड की सेटिंग",
    severityLabel: "Severity", plainOn: "आसान भाषा: चालू", plainOff: "आसान भाषा: बंद",
    flaggedLinks: "इस ईमेल में चिह्नित link", noSummary: "कोई सारांश नहीं मिला।",
    noReasons: "जोखिम के खास कारण नहीं बताए गए।", noFindings: "कोई finding नहीं मिली।",
    urls: "URL findings", content: "ईमेल के शब्दों की findings", authentication: "Authentication",
    routing: "ईमेल का रास्ता", original: "बैकएंड की जानकारी", evidence: "सबूत",
    redirectStatus: "Redirect status", simpleWords: "आसान भाषा में", what: "इसका मतलब",
    todo: "आप क्या कर सकते हैं", languageEnglish: "English", languageHindi: "हिन्दी",
    saved: "बैकएंड URL सेव हो गया।", invalidUrl: "सही backend URL डालें।",
    backendCredential: "ऐसा HTTP या HTTPS backend URL डालें जिसमें login जानकारी न हो।",
    permissionDenied: "इस backend की अनुमति नहीं मिली।",
    backendUnreadable: "Backend से पढ़ा न जा सकने वाला जवाब मिला", backendRequestFailed: "अनुरोध पूरा नहीं हुआ",
    invalidResponse: "Backend से सही analysis जवाब नहीं मिला।",
    backendUnavailable: "SuSo Shield backend से संपर्क नहीं हो पाया।",
    reading: "खुला ईमेल पढ़ रहे हैं…", analyzing: "ईमेल का विश्लेषण हो रहा है…", complete: "विश्लेषण पूरा हुआ।",
    couldNotFindTab: "खुला हुआ tab नहीं मिला।",
    openWebmail: "पहले Gmail या Outlook Web खोलकर कोई ईमेल चुनें।",
    openEmail: "पहले कोई ईमेल खोलें, फिर दोबारा कोशिश करें।",
    couldNotRead: "ईमेल पढ़ा नहीं जा सका। उसे फिर से खोलकर कोशिश करें।",
    analysisFailed: "विश्लेषण पूरा नहीं हो सका।", couldNotScan: "ईमेल स्कैन नहीं हो सका।",
    warningTitle: "SuSo Shield: इस link पर चेतावनी मिली", dialogLabel: "SuSo Shield link की चेतावनी",
    linkTextShows: "Link में लिखा है:", linkGoesTo: "Link यहाँ जाता है:",
    goBack: "वापस जाएँ", continueAnyway: "फिर भी जारी रखें", copyLink: "Link कॉपी करें",
    languageMarathi: "मराठी", rememberSenders: "इस डिवाइस पर sender याद रखें",
    rememberSendersNote: "इस डिवाइस पर सिर्फ sender का पता और पुराने risk level सेव होते हैं।",
    senderHistory: "Sender का इतिहास (सिर्फ संदर्भ, risk score का हिस्सा नहीं)",
    memoryFirst: "इस browser में इस sender का mail पहली बार स्कैन किया गया है।",
    memoryEarlier: "इस browser में आपने इस sender के {n} पहले email स्कैन किए हैं।",
    memoryBreakdown: "पहले के नतीजे: {levels}", memoryPriorHigh: "इस sender के पहले email को {levels} बताया गया था।",
    memoryLimit: "यह जानकारी सिर्फ इस browser में किए गए scans पर आधारित है। Email में sender का नाम और पता नकली हो सकता है।",
    forgetSender: "इस sender को भूलें", clearSenderHistory: "Sender का इतिहास मिटाएँ", confirmClear: "पूरा sender इतिहास मिटाएँ?",
    confirmClearYes: "मिटाने की पुष्टि करें", cancel: "रद्द करें", reportThis: "रिपोर्ट करें", reportTitle: "रिपोर्ट सारांश",
    includeSender: "Sender का पता शामिल करें", includeSubject: "Subject शामिल करें", includeUrls: "चिह्नित URL शामिल करें (defanged)",
    includeEvidence: "सबूत के उद्धरण शामिल करें", includeAnalysisId: "Analysis ID शामिल करें", copySummary: "सारांश कॉपी करें",
    emailIT: "IT टीम को ईमेल करें", itEmailLabel: "IT टीम का ईमेल पता", addItEmail: "इसे चालू करने के लिए IT ईमेल पता जोड़ें।",
    invalidItEmail: "सही ईमेल पता डालें।", copied: "कॉपी हो गया", truncated: "ईमेल ड्राफ्ट छोटा किया गया; पूरा पाठ पाने के लिए सारांश कॉपी करें।",
    officialChannels: "आधिकारिक रिपोर्टिंग चैनल", copy: "कॉपी करें", open: "खोलें", safetyTip: "अगर पैसे गए हैं, तो तुरंत 1930 पर कॉल करें और अपने बैंक से संपर्क करें।",
    close: "बंद करें", copyFailed: "कॉपी नहीं हुआ। Preview text चुनकर कॉपी करें।", openFailed: "पेज नहीं खुल सका।"
  },
  mr: {
    emailScan: "ईमेल फिशिंग स्कॅन", backendUrl: "बॅकएंड URL", save: "जतन करा",
    scanEmail: "हा ईमेल स्कॅन करा", clickGuard: "क्लिक गार्ड",
    guardDescription: "विश्लेषणात नोंदवलेला दुवा उघडण्यापूर्वी सूचना देते.",
    enableGuard: "क्लिक गार्ड सुरू करा", statusLow: "LOW", statusMedium: "MEDIUM",
    statusHigh: "HIGH", statusCritical: "CRITICAL", topReasons: "मुख्य कारणे",
    language: "भाषा", preferences: "भाषा आणि सोप्या स्पष्टीकरणाच्या सेटिंग्ज", clickGuardSettings: "क्लिक गार्ड सेटिंग्ज",
    severityLabel: "तीव्रता", plainOn: "सोपे स्पष्टीकरण: सुरू", plainOff: "सोपे स्पष्टीकरण: बंद",
    flaggedLinks: "या ईमेलमधील नोंदवलेले दुवे", noSummary: "सारांश उपलब्ध नाही.",
    noReasons: "विशिष्ट जोखीम कारणे नोंदवली नाहीत.", noFindings: "काही निष्कर्ष नोंदवले नाहीत.",
    urls: "URL निष्कर्ष", content: "मजकुरातील निष्कर्ष", authentication: "प्रमाणीकरण",
    routing: "ईमेलचा मार्ग", original: "बॅकएंड तपशील", evidence: "पुरावा",
    redirectStatus: "पुनर्निर्देशन स्थिती", simpleWords: "सोप्या शब्दांत", what: "याचा अर्थ",
    todo: "तुम्ही काय करू शकता", languageEnglish: "English", languageHindi: "हिन्दी",
    saved: "बॅकएंड URL जतन केला.", invalidUrl: "योग्य बॅकएंड URL द्या.",
    backendCredential: "लॉगिन माहिती नसलेला HTTP किंवा HTTPS बॅकएंड URL वापरा.",
    permissionDenied: "या बॅकएंडसाठी परवानगी मिळाली नाही.",
    backendUnreadable: "बॅकएंडकडून वाचता न येणारे उत्तर मिळाले", backendRequestFailed: "विनंती अयशस्वी",
    invalidResponse: "बॅकएंडकडून अवैध विश्लेषण उत्तर मिळाले.", backendUnavailable: "SuSo Shield बॅकएंडशी संपर्क झाला नाही.",
    reading: "उघडलेला ईमेल वाचत आहे…", analyzing: "ईमेलचे विश्लेषण सुरू आहे…", complete: "विश्लेषण पूर्ण झाले.",
    couldNotFindTab: "सक्रिय टॅब सापडला नाही.", openWebmail: "आधी Gmail किंवा Outlook Web उघडून ईमेल निवडा.",
    openEmail: "आधी ईमेल उघडा आणि पुन्हा प्रयत्न करा.", couldNotRead: "ईमेल वाचता आला नाही. तो पुन्हा उघडून प्रयत्न करा.",
    analysisFailed: "विश्लेषण विनंती अयशस्वी झाली.", couldNotScan: "ईमेल स्कॅन करता आला नाही.",
    warningTitle: "SuSo Shield: या दुव्याबद्दल सूचना", dialogLabel: "SuSo Shield दुवा सूचना",
    linkTextShows: "दुव्यावर दिसणारा मजकूर:", linkGoesTo: "दुवा प्रत्यक्ष येथे जातो:",
    goBack: "मागे जा", continueAnyway: "तरीही पुढे जा", copyLink: "दुवा कॉपी करा",
    languageMarathi: "मराठी", rememberSenders: "या डिव्हाइसवर पाठवणारे लक्षात ठेवा",
    rememberSendersNote: "फक्त पाठवणाऱ्याचा पत्ता आणि मागील जोखीम पातळी या डिव्हाइसवर साठवली जाते.",
    senderHistory: "पाठवणाऱ्याचा इतिहास (फक्त संदर्भ; जोखीम गुणांचा भाग नाही)",
    memoryFirst: "या ब्राउझरमध्ये या पाठवणाऱ्याचा ईमेल प्रथमच स्कॅन केला आहे.",
    memoryEarlier: "या ब्राउझरमध्ये या पाठवणाऱ्याचे {n} आधीचे ईमेल तुम्ही स्कॅन केले आहेत.",
    memoryBreakdown: "आधीचे निकाल: {levels}", memoryPriorHigh: "या पाठवणाऱ्याच्या आधीच्या ईमेलला {levels} पातळी मिळाली होती.",
    memoryLimit: "ही माहिती फक्त या ब्राउझरमध्ये केलेल्या स्कॅनवर आधारित आहे. ईमेलमधील पाठवणाऱ्याचे नाव आणि पत्ता बनावट असू शकतात.",
    forgetSender: "हा पाठवणारा विसरा", clearSenderHistory: "पाठवणाऱ्यांचा इतिहास पुसा", confirmClear: "संपूर्ण इतिहास पुसायचा?",
    confirmClearYes: "पुसण्याची खात्री करा", cancel: "रद्द करा", reportThis: "याची नोंद करा", reportTitle: "अहवालाचा सारांश",
    includeSender: "पाठवणाऱ्याचा पत्ता समाविष्ट करा", includeSubject: "विषय समाविष्ट करा", includeUrls: "नोंदवलेले URL समाविष्ट करा (defanged)",
    includeEvidence: "पुराव्याचे उद्धरण समाविष्ट करा", includeAnalysisId: "Analysis ID समाविष्ट करा", copySummary: "सारांश कॉपी करा",
    emailIT: "IT टीमला ईमेल करा", itEmailLabel: "IT टीमचा ईमेल पत्ता", addItEmail: "हे सुरू करण्यासाठी IT ईमेल पत्ता जोडा.",
    invalidItEmail: "वैध ईमेल पत्ता द्या.", copied: "कॉपी झाले", truncated: "ईमेल मसुदा लहान केला; पूर्ण मजकूरासाठी सारांश कॉपी करा.",
    officialChannels: "अधिकृत तक्रार मार्ग", copy: "कॉपी करा", open: "उघडा", safetyTip: "पैसे गेले असल्यास लगेच 1930 वर फोन करा आणि बँकेशी संपर्क साधा.",
    close: "बंद करा", copyFailed: "कॉपी करता आले नाही. Preview मधील मजकूर निवडून कॉपी करा.", openFailed: "पृष्ठ उघडता आले नाही."
  }
};

const LANGUAGES = ["en", "hi", "mr"];
const EXPLANATIONS = {
  en: {
    MALFORMED_URL: { title: "Link could not be read", what: "This kind of link is written in a way the analyzer could not safely parse.", todo: "Avoid opening unexpected links. If needed, check with someone you trust first." },
    IP_LITERAL_HOST: { title: "Link uses a number address", what: "A link that points directly to a network address can hide who operates the site.", todo: "Do not enter passwords or payment details. Visit the company through a website you already trust." },
    DECEPTIVE_USERINFO: { title: "Link has extra sign-in text", what: "Some links place text before the site address to make the destination harder to recognize.", todo: "Do not open unexpected links. Check the company using a website or number you already trust." },
    LOOKALIKE_DOMAIN: { title: "Website name looks similar", what: "A domain with a similar spelling can be used to imitate a familiar service.", todo: "Check the address carefully and use a saved or already trusted website instead." },
    PUNYCODE_DOMAIN: { title: "Website uses encoded letters", what: "Some domain names encode characters that can look like ordinary letters.", todo: "Avoid signing in through this link. Open the service using a website you already trust." },
    EXCESSIVE_SUBDOMAINS: { title: "Link has many name sections", what: "Long chains of subdomains can make the main website name harder to spot.", todo: "Pause before opening it and check the main domain with someone you trust." },
    SUSPICIOUS_REDIRECT_PARAM: { title: "Link may send you elsewhere", what: "A redirect-style part can point a link to another destination. That destination was not checked here.", todo: "Do not follow unexpected links. Find the service through a website you already trust." },
    URL_SHORTENER: { title: "Shortened link", what: "A short link hides the full destination until it is opened.", todo: "Avoid opening a short link you did not expect. Ask the sender through a trusted channel if unsure." },
    VERY_LONG_PATH: { title: "Unusually long link", what: "A long address can make the destination harder to review.", todo: "Do not enter personal or payment details after following an unexpected link." },
    MANY_ENCODED_CHARACTERS: { title: "Link contains encoded text", what: "Many encoded characters can make parts of an address difficult to read.", todo: "Use a trusted website address instead of opening an unexpected link." },
    DISPLAYED_LINK_MISMATCH: { title: "Shown link and destination differ", what: "The text shown for a link can name a different website from its destination.", todo: "Do not rely on the displayed words. Visit the company through a website you already trust." },
    CREDENTIAL_REQUEST: { title: "Request for sign-in details", what: "Messages asking for passwords, OTPs, or PINs can be used to collect private account details.", todo: "Never share passwords, OTPs, or PINs by email. Contact the company using a number or website you already trust." },
    URGENCY: { title: "Urgent wording", what: "Pressure to act quickly is often used to make people skip careful checks.", todo: "Pause and check through a trusted website or ask someone you trust before acting." },
    THREATENING_LANGUAGE: { title: "Threatening wording", what: "Threats about accounts or legal action can be used to create fear and rush a response.", todo: "Do not use contact details in the email. Check with the organization through a trusted channel." },
    PAYMENT_REQUEST: { title: "Payment wording", what: "Unexpected payment or transfer requests can be used to persuade someone to send money.", todo: "Confirm the request with the organization using a number or website you already trust." },
    ACCOUNT_VERIFICATION: { title: "Account check request", what: "A request to verify an account or identity can be used to collect private information.", todo: "Do not share account details from an email link. Open the service through a trusted website." },
    IMPERSONATION_INDICATOR: { title: "Support identity wording", what: "A message may use familiar support-team wording even when the sender identity needs checking.", todo: "Contact the organization through a number or website you already trust." },
    SUSPICIOUS_ATTACHMENT: { title: "Attachment caution", what: "Some attachment types or requests to enable macros can carry unwanted software.", todo: "Do not open unexpected attachments or enable macros. Ask someone you trust if unsure." }
  },
  hi: {
    MALFORMED_URL: { title: "Link पढ़ा नहीं जा सका", what: "इस तरह का link ऐसे लिखा है कि विश्लेषण उसे सुरक्षित रूप से समझ नहीं पाया।", todo: "अनजान link न खोलें। ज़रूरत हो तो पहले किसी भरोसेमंद व्यक्ति से पूछें।" },
    IP_LITERAL_HOST: { title: "Link में नंबर वाला पता है", what: "सीधे network address पर जाने वाले link से यह पहचानना मुश्किल हो सकता है कि site कौन चलाता है।", todo: "Password या payment जानकारी न डालें। कंपनी की जानी-पहचानी website खोलें।" },
    DECEPTIVE_USERINFO: { title: "Link में extra sign-in text है", what: "कुछ link में site के पते से पहले ऐसा text होता है जिससे असली destination पहचानना मुश्किल हो सकता है।", todo: "अनजान link न खोलें। कंपनी की जानी-पहचानी website या नंबर से जाँचें।" },
    LOOKALIKE_DOMAIN: { title: "Website का नाम मिलता-जुलता है", what: "मिलती-जुलती spelling वाला domain किसी जानी-पहचानी service जैसा दिख सकता है।", todo: "पता ध्यान से देखें और पहले से भरोसेमंद website इस्तेमाल करें।" },
    PUNYCODE_DOMAIN: { title: "Website में छिपे हुए अक्षर हैं", what: "कुछ domain ऐसे अक्षर encode करते हैं जो आम अक्षरों जैसे दिख सकते हैं।", todo: "इस link से sign in न करें। जानी-पहचानी website से service खोलें।" },
    EXCESSIVE_SUBDOMAINS: { title: "Link में नाम के कई हिस्से हैं", what: "बहुत सारे subdomain होने पर असली website का नाम पहचानना मुश्किल हो सकता है।", todo: "खोलने से पहले रुकें और किसी भरोसेमंद व्यक्ति से मुख्य domain जाँचें।" },
    SUSPICIOUS_REDIRECT_PARAM: { title: "Link कहीं और भेज सकता है", what: "Redirect वाला हिस्सा link को किसी दूसरे पते पर भेज सकता है। यहाँ वह पता जाँचा नहीं गया।", todo: "अनजान link न खोलें। जानी-पहचानी website से service ढूँढें।" },
    URL_SHORTENER: { title: "छोटा किया हुआ link", what: "छोटे link में पूरा destination छिपा रहता है।", todo: "जिस छोटे link की उम्मीद न हो उसे न खोलें। शक हो तो भरोसे के तरीके से sender से पूछें।" },
    VERY_LONG_PATH: { title: "Link बहुत लंबा है", what: "बहुत लंबा पता देखकर उसका destination जाँचना मुश्किल हो सकता है।", todo: "अनजान link खोलने के बाद निजी या payment जानकारी न डालें।" },
    MANY_ENCODED_CHARACTERS: { title: "Link में encoded text है", what: "बहुत से encoded अक्षरों के कारण पते के कुछ हिस्से पढ़ना मुश्किल हो सकता है।", todo: "अनजान link के बजाय भरोसेमंद website का पता इस्तेमाल करें।" },
    DISPLAYED_LINK_MISMATCH: { title: "दिखाया गया नाम और destination अलग हैं", what: "Link पर दिखा text किसी दूसरी website का नाम बता सकता है।", todo: "सिर्फ दिखे हुए शब्दों पर भरोसा न करें। कंपनी की जानी-पहचानी website खोलें।" },
    CREDENTIAL_REQUEST: { title: "Sign-in जानकारी माँगी गई", what: "Password, OTP या PIN माँगने वाले message निजी account जानकारी लेने की कोशिश हो सकते हैं।", todo: "Email पर password, OTP या PIN कभी न दें। कंपनी से जानी-पहचानी website या नंबर पर बात करें।" },
    URGENCY: { title: "जल्दी करने का दबाव", what: "तुरंत काम करने का दबाव लोगों को जाँच किए बिना कदम उठाने पर मजबूर कर सकता है।", todo: "रुककर भरोसेमंद website से जाँचें या किसी भरोसेमंद व्यक्ति से पूछें।" },
    THREATENING_LANGUAGE: { title: "धमकी जैसी भाषा", what: "Account या कानूनी कार्रवाई की धमकी डराकर जल्दी जवाब लेने के लिए इस्तेमाल हो सकती है।", todo: "Email में दिए contact का इस्तेमाल न करें। संस्था से भरोसेमंद तरीके से संपर्क करें।" },
    PAYMENT_REQUEST: { title: "Payment की बात", what: "अचानक payment या पैसे भेजने की माँग किसी को पैसे भेजने के लिए मनाने की कोशिश हो सकती है।", todo: "संस्था की जानी-पहचानी website या नंबर से माँग की पुष्टि करें।" },
    ACCOUNT_VERIFICATION: { title: "Account जाँचने की माँग", what: "Account या पहचान जाँचने की माँग निजी जानकारी लेने की कोशिश हो सकती है।", todo: "Email link पर account जानकारी न दें। Service को भरोसेमंद website से खोलें।" },
    IMPERSONATION_INDICATOR: { title: "Support team जैसा दावा", what: "Message में support team जैसी भाषा हो सकती है, फिर भी sender की पहचान जाँचना ज़रूरी है।", todo: "संस्था से जानी-पहचानी website या नंबर पर संपर्क करें।" },
    SUSPICIOUS_ATTACHMENT: { title: "Attachment से सावधानी", what: "कुछ तरह के attachment या macros चालू करने की माँग में unwanted software हो सकता है।", todo: "अनजान attachment न खोलें और macros चालू न करें। शक हो तो भरोसे के व्यक्ति से पूछें।" }
  }
};

const GLOSSARY = {
  authStatus: {
    PASS: { en: "A trusted receiver reported a pass.", hi: "भरोसेमंद receiver ने pass बताया।" },
    FAIL: { en: "A trusted receiver reported a failure.", hi: "भरोसेमंद receiver ने failure बताया।" },
    NOT_FOUND: { en: "No result was available, which is not the same as a failure.", hi: "कोई नतीजा उपलब्ध नहीं था; इसका मतलब failure नहीं है।" },
    NOT_VERIFIED: { en: "This result came from the email itself, so it cannot be trusted as proof.", hi: "यह नतीजा email के अंदर से आया है, इसलिए इसे पक्का सबूत नहीं मान सकते।" },
    ERROR: { en: "The result could not be analyzed.", hi: "इस नतीजे का विश्लेषण नहीं हो पाया।" }
  },
  authSource: {
    TRUSTED_RECEIVER: { en: "Reported by a trusted receiving system.", hi: "भरोसेमंद receiving system ने बताया।" },
    UPLOADED_HEADER: { en: "Taken from the email header and not independently verified.", hi: "Email header से मिला; अलग से जाँचा नहीं गया।" },
    UNAVAILABLE: { en: "No trusted source was available.", hi: "भरोसेमंद source उपलब्ध नहीं था।" }
  },
  routingStatus: {
    NORMAL: { en: "No routing inconsistency was reported.", hi: "रास्ते में कोई गड़बड़ी नहीं बताई गई।" },
    REVIEW: { en: "Some routing details need a closer look.", hi: "ईमेल के रास्ते की कुछ जानकारी फिर से जाँचनी चाहिए।" },
    NOT_FOUND: { en: "No result was available, which is not the same as a failure.", hi: "कोई नतीजा उपलब्ध नहीं था; इसका मतलब failure नहीं है।" },
    ERROR: { en: "The routing details could not be analyzed.", hi: "ईमेल के रास्ते की जानकारी का विश्लेषण नहीं हो पाया।" }
  },
  severity: {
    LOW: { en: "Lower priority warning sign.", hi: "कम प्राथमिकता वाला चेतावनी संकेत।" },
    MEDIUM: { en: "A warning sign that deserves care.", hi: "ध्यान देने योग्य चेतावनी संकेत।" },
    HIGH: { en: "A stronger warning sign; take care before acting.", hi: "ज़्यादा गंभीर चेतावनी संकेत; कदम उठाने से पहले जाँचें।" }
  },
  riskLevel: {
    LOW: { en: "The analysis reported a lower risk level.", hi: "विश्लेषण में कम risk level बताया गया।" },
    MEDIUM: { en: "The analysis reported a medium risk level.", hi: "विश्लेषण में medium risk level बताया गया।" },
    HIGH: { en: "The analysis reported a high risk level.", hi: "विश्लेषण में high risk level बताया गया।" },
    CRITICAL: { en: "The analysis reported a critical risk level.", hi: "विश्लेषण में critical risk level बताया गया।" }
  },
  redirectStatus: {
    NOT_CHECKED_OFFLINE: { en: "The link destination was not checked.", hi: "Link का destination जाँचा नहीं गया।" },
    OFFLINE_FIXTURE: { en: "This matched an offline example; the link was not visited.", hi: "यह offline example से मिला; link खोला नहीं गया।" },
    UNVERIFIED: { en: "The link destination was not checked.", hi: "Link का destination जाँचा नहीं गया।" }
  }
};

(() => {
  let lang = "en";
  let plainMode = true;
  const ready = new Promise((resolve) => {
    try {
      chrome.storage.local.get({ lang: "en", plainMode: true }, (values) => {
        lang = LANGUAGES.includes(values.lang) ? values.lang : "en";
        plainMode = values.plainMode !== false;
        resolve();
      });
    } catch { resolve(); }
  });
  try {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local") return;
      if (changes.lang) lang = LANGUAGES.includes(changes.lang.newValue) ? changes.lang.newValue : "en";
      if (changes.plainMode) plainMode = changes.plainMode.newValue !== false;
    });
  } catch { }
  function t(key, values = {}) {
    const template = STRINGS[lang]?.[key] ?? STRINGS.en?.[key] ?? String(key || "");
    return template.replace(/\{([^}]+)\}/g, (_match, name) => String(values[name] ?? `{${name}}`));
  }
  function explain(findingType) {
    return EXPLANATIONS[lang]?.[findingType] ?? EXPLANATIONS.en?.[findingType] ?? {
      title: "Warning sign", what: "This is a warning sign found by the analysis. Be careful and do not enter passwords or payment details.",
      todo: lang === "hi" ? "सावधान रहें और password या payment जानकारी न दें।" : "Be careful and do not enter passwords or payment details."
    };
  }
  function glossary(group, value) {
    const entry = GLOSSARY[group]?.[value];
    return entry?.[lang] ?? entry?.en ?? (lang === "hi" ? "इस मान की आसान जानकारी उपलब्ध नहीं है।" : lang === "mr" ? "या मूल्याचे सोपे स्पष्टीकरण उपलब्ध नाही." : "No plain-language note is available for this value.");
  }
  function getLang() { return lang; }
  function setLang(value) {
    lang = LANGUAGES.includes(value) ? value : "en";
    try { chrome.storage.local.set({ lang }); } catch { }
    return lang;
  }
  function getPlainMode() { return plainMode; }
  function setPlainMode(value) {
    plainMode = value !== false;
    try { chrome.storage.local.set({ plainMode }); } catch { }
    return plainMode;
  }
  globalThis.SuSoI18n = { ready, t, explain, glossary, getLang, setLang, getPlainMode, setPlainMode, STRINGS, LANGUAGES, EXPLANATIONS, GLOSSARY };
})();
