const STRINGS = {
  en: {
    emailScan: "Email warning check", backendUrl: "Backend URL", save: "Save",
    scanEmail: "Scan this email", scanAgain: "Scan again", scannedAutomatically: "Scanned automatically · {time}", autoScanLabel: "Scan emails automatically when I open them", autoScanHelper: "Opened emails are sent to your configured server: {host}.", autoNoticeLocal: "Automatic scanning is on. Emails you open are analysed on your own computer.", autoNoticeRemote: "Automatic scanning is on. Emails you open are sent to {host}.", clickGuard: "Click Guard",
    guardDescription: "Warns before you open links flagged by the analysis.",
    enableGuard: "Enable Click Guard", statusLow: "LOW", statusMedium: "MEDIUM",
    statusHigh: "HIGH", statusCritical: "CRITICAL", topReasons: "Top reasons",
    language: "Language", preferences: "Language and display settings", clickGuardSettings: "Click Guard settings",
    severityLabel: "Warning level", advancedDetails: "Advanced details", advancedOff: "Advanced details: OFF", advancedOn: "Advanced details: ON",
    flaggedLinks: "flagged links in this email", noSummary: "No summary was provided.",
    noReasons: "No specific risk reasons were reported.", noFindings: "No findings were reported.",
    urls: "URL findings", content: "Content findings", authentication: "Authentication", limitations: "Limitations",
    routing: "Routing", original: "Backend details", evidence: "Evidence",
    redirectStatus: "Redirect status", simpleWords: "In simple words", what: "What it can mean",
    todo: "What you can do", languageEnglish: "English", languageHindi: "हिन्दी",
    saved: "Backend URL saved.", invalidUrl: "Enter a valid backend URL.",
    backendCredential: "Use an HTTP or HTTPS backend URL without embedded credentials.",
    permissionDenied: "Permission for this backend was not granted.",
    backendUnreadable: "Backend returned an unreadable response", backendRequestFailed: "Request failed",
    invalidResponse: "Backend returned an invalid analysis response.",
    backendUnavailable: "Could not reach the SuSo Shield backend.",
    reading: "Reading the open email…", analyzing: "Analyzing email…", analysing: "Analysing…", stillWorking: "Still working…", scoreUnavailable: "Score unavailable", gaugeAria: "Risk score {score} out of 100, level {level}",
    levelLow: "Low", levelMedium: "Medium", levelHigh: "High", levelCritical: "Critical", theme: "Theme", themeAuto: "Auto", themeLight: "Light", themeDark: "Dark", dismissBanner: "Dismiss scan result", complete: "Analysis complete.",
    scanResult: "Scan result", showFull: "Show full", showLess: "Show less",
    couldNotFindTab: "Could not find the active tab.",
    openWebmail: "Open Gmail or Outlook Web and select an email first.",
    openEmail: "Open an email message first, then try again.",
    couldNotRead: "Could not read this email. Try opening it again.",
    analysisFailed: "The analysis request failed.", couldNotScan: "Could not scan this email.",
    warningTitle: "SuSo Shield: warning about this link", dialogLabel: "SuSo Shield link warning",
    linkTextShows: "The link says:", linkGoesTo: "It really goes to:",
    goBack: "Go back", continueAnyway: "Continue anyway", copyLink: "Copy link",
    languageMarathi: "मराठी", rememberSenders: "Remember senders on this device",
    rememberSendersNote: "Saves sender names and past warning levels on this device.",
    senderHistory: "Past checks for this sender",
    memoryFirst: "This is your first check for this sender in this browser.",
    memoryEarlier: "You checked {n} earlier emails from this sender in this browser.",
    memoryBreakdown: "Earlier levels: {levels}", memoryPriorHigh: "An earlier email from this sender had this level: {levels}.",
    memoryLimit: "This only shows checks from this browser. Sender names and addresses can be faked.",
    forgetSender: "Forget this sender", clearSenderHistory: "Clear sender history", confirmClear: "Clear all sender history?",
    confirmClearYes: "Confirm clear", cancel: "Cancel", reportThis: "Report this", reportTitle: "Report summary",
    includeSender: "Include sender address", includeSubject: "Include subject", includeUrls: "Include flagged URLs (defanged)",
    includeEvidence: "Include evidence quotes", includeAnalysisId: "Include Analysis ID", copySummary: "Copy summary",
    emailIT: "Email to IT team", itEmailLabel: "IT team email address", addItEmail: "Add an IT email address to enable this.",
    invalidItEmail: "Enter a valid email address.", copied: "Copied", truncated: "Email draft shortened; use Copy summary for the full text.",
    officialChannels: "Official reporting channels", copy: "Copy", open: "Open", safetyTip: "If you lost money, call 1930 immediately and contact your bank.",
    linkAnatomy: "Show link parts", linkAnatomyHide: "Hide link parts", linkAnatomyTitle: "Link parts", anatomyTextLabel: "The link says",
    anatomyParts: "Parts", anatomyScheme: "Start", anatomyUserinfo: "Text before @", anatomyHost: "Website name",
    anatomyPort: "Number", anatomyPath: "Page", anatomyQuery: "Extra details", anatomyFragment: "Page part",
    anatomySchemeTip: "The scheme is written before the colon.", anatomyUserinfoTip: "This text appears before @ in the address.",
    anatomyHostTip: "The website name comes after @. Without @, it is the first part.", anatomyPortTip: "A number may follow the website name after a colon.",
    anatomyPathTip: "This part comes after the website name.", anatomyQueryTip: "Extra details follow the question mark.", anatomyFragmentTip: "This page part follows the number sign.",
    anatomyNoScheme: "Not given", anatomyNoDomain: "The check did not find a website name for this link.",
    anatomyReportedDomain: "Website name in the report", anatomyReportedBy: "Found in the check", anatomyEvidence: "From the email",
    anatomyDisplayOnly: "display only", anatomyDecodedPath: "Readable page part", anatomyShowFull: "Show full", anatomyShowLess: "Show less",
    anatomyNotWebLink: "Not a website link", anatomyRaw: "Full link", anatomyUserinfoNote: "Text before @ is not the website name. The name comes after @.",
    anatomyIpNote: "This link uses a number instead of a website name.", anatomyPunycodeNote: "This name has letters written in a special way.",
    anatomyHiddenNote: "Hidden marks are shown with visible signs.", anatomyUnusualNote: "This link has spaces, quotes, or backslashes.",
    levelHeadlineLow: "We did not find clear warning signs. This does not guarantee the email is safe.",
    levelHeadlineMedium: "We found some warning signs. Be careful.",
    levelHeadlineHigh: "We found serious warning signs. Do not click links, open files or reply.",
    levelHeadlineCritical: "We found strong warning signs. Do not click links, open files, reply or share any details.",
    noResultLine: "Some checks could not be done ({n}). They are listed in the full report.",
    automatedCaveat: "This is an automated check, not proof.", fromEmail: "From the email:", whatMeans: "What this means", whatTodo: "What you can do", emptyProblems: "No problems found here.",
    headerAuthFail: "The sender's identity check did not pass.", headerRoutingReview: "The email's travel path looks odd.",
    reportIntro: "This is the full technical report. Share it with your IT team or a reporting office.",
    tabAll: "All", tabHeaders: "Checks", tabUrls: "Web addresses", tabContent: "Email text", problemGroups: "Problem groups", downloadPdf: "Download PDF", runAnother: "Run another", warningSign: "Warning sign", showInEmail: "Show in email", couldNotHighlight: "Could not show this part of the email.", pdfDownloaded: "PDF downloaded.", pdfFailed: "Could not download the PDF.",
    bannerWarnings: "{n} warning signs found", bannerNone: "No clear warning signs",
    close: "Close", copyFailed: "Could not copy. Select and copy the preview text.", openFailed: "Could not open the requested page."
  },
  hi: {
    emailScan: "ईमेल फ़िशिंग स्कैन", backendUrl: "बैकएंड URL", save: "सेव करें",
    scanEmail: "इस ईमेल को स्कैन करें", scanAgain: "फिर से स्कैन करें", scannedAutomatically: "अपने आप स्कैन हुआ · {time}", autoScanLabel: "ईमेल खोलते ही अपने आप स्कैन करें", autoScanHelper: "खोले गए ईमेल आपके सर्वर पर भेजे जाते हैं: {host}।", autoNoticeLocal: "अपने आप स्कैन चालू है। खुले ईमेल का विश्लेषण आपके कंप्यूटर पर होता है।", autoNoticeRemote: "अपने आप स्कैन चालू है। खुले ईमेल {host} पर भेजे जाते हैं।", clickGuard: "क्लिक गार्ड",
    guardDescription: "विश्लेषण में चिह्नित link खोलने से पहले चेतावनी देता है।",
    enableGuard: "क्लिक गार्ड चालू करें", statusLow: "LOW", statusMedium: "MEDIUM",
    statusHigh: "HIGH", statusCritical: "CRITICAL", topReasons: "मुख्य कारण",
    language: "भाषा", preferences: "भाषा और दिखाने की सेटिंग", clickGuardSettings: "क्लिक गार्ड की सेटिंग",
    severityLabel: "चेतावनी स्तर", advancedDetails: "ज़्यादा जानकारी", advancedOff: "ज़्यादा जानकारी: बंद", advancedOn: "ज़्यादा जानकारी: चालू",
    flaggedLinks: "इस ईमेल में चिह्नित link", noSummary: "कोई सारांश नहीं मिला।",
    noReasons: "जोखिम के खास कारण नहीं बताए गए।", noFindings: "कोई finding नहीं मिली।",
    urls: "URL findings", content: "ईमेल के शब्दों की findings", authentication: "Authentication", limitations: "सीमाएँ",
    routing: "ईमेल का रास्ता", original: "बैकएंड की जानकारी", evidence: "सबूत",
    redirectStatus: "Redirect status", simpleWords: "आसान भाषा में", what: "इसका मतलब",
    todo: "आप क्या कर सकते हैं", languageEnglish: "English", languageHindi: "हिन्दी",
    saved: "बैकएंड URL सेव हो गया।", invalidUrl: "सही backend URL डालें।",
    backendCredential: "ऐसा HTTP या HTTPS backend URL डालें जिसमें login जानकारी न हो।",
    permissionDenied: "इस backend की अनुमति नहीं मिली।",
    backendUnreadable: "Backend से पढ़ा न जा सकने वाला जवाब मिला", backendRequestFailed: "अनुरोध पूरा नहीं हुआ",
    invalidResponse: "Backend से सही analysis जवाब नहीं मिला।",
    backendUnavailable: "SuSo Shield backend से संपर्क नहीं हो पाया।",
    reading: "खुला ईमेल पढ़ रहे हैं…", analyzing: "ईमेल का विश्लेषण हो रहा है…", analysing: "विश्लेषण हो रहा है…", stillWorking: "काम जारी है…", scoreUnavailable: "स्कोर उपलब्ध नहीं है", gaugeAria: "100 में से जोखिम स्कोर {score}, स्तर {level}",
    levelLow: "कम", levelMedium: "मध्यम", levelHigh: "उच्च", levelCritical: "अत्यधिक", theme: "थीम", themeAuto: "अपने-आप", themeLight: "हल्की", themeDark: "गहरी", dismissBanner: "स्कैन नतीजा बंद करें", complete: "विश्लेषण पूरा हुआ।",
    scanResult: "स्कैन का नतीजा", showFull: "पूरा दिखाएँ", showLess: "कम दिखाएँ",
    couldNotFindTab: "खुला हुआ tab नहीं मिला।",
    openWebmail: "पहले Gmail या Outlook Web खोलकर कोई ईमेल चुनें।",
    openEmail: "पहले कोई ईमेल खोलें, फिर दोबारा कोशिश करें।",
    couldNotRead: "ईमेल पढ़ा नहीं जा सका। उसे फिर से खोलकर कोशिश करें।",
    analysisFailed: "विश्लेषण पूरा नहीं हो सका।", couldNotScan: "ईमेल स्कैन नहीं हो सका।",
    warningTitle: "SuSo Shield: इस link पर सावधानी रखें", dialogLabel: "SuSo Shield link की चेतावनी",
    linkTextShows: "Link पर लिखा है:", linkGoesTo: "यह यहाँ जाता है:",
    goBack: "वापस जाएँ", continueAnyway: "फिर भी जारी रखें", copyLink: "Link कॉपी करें",
    languageMarathi: "मराठी", rememberSenders: "इस डिवाइस पर sender याद रखें",
    rememberSendersNote: "इस डिवाइस पर भेजने वाले का नाम और पुराने चेतावनी स्तर सहेजता है।",
    senderHistory: "इस भेजने वाले के पुराने जाँच नतीजे",
    memoryFirst: "इस ब्राउज़र में इस भेजने वाले की यह पहली जाँच है।",
    memoryEarlier: "आपने इस ब्राउज़र में इस भेजने वाले के {n} पुराने ईमेल जाँचे हैं।",
    memoryBreakdown: "पुराने स्तर: {levels}", memoryPriorHigh: "इस भेजने वाले के पुराने ईमेल का स्तर था: {levels}।",
    memoryLimit: "यहाँ सिर्फ इसी ब्राउज़र की जाँच दिखती हैं। भेजने वाले का नाम और पता नकली हो सकता है।",
    forgetSender: "इस sender को भूलें", clearSenderHistory: "Sender का इतिहास मिटाएँ", confirmClear: "पूरा sender इतिहास मिटाएँ?",
    confirmClearYes: "मिटाने की पुष्टि करें", cancel: "रद्द करें", reportThis: "रिपोर्ट करें", reportTitle: "रिपोर्ट सारांश",
    includeSender: "Sender का पता शामिल करें", includeSubject: "Subject शामिल करें", includeUrls: "चिह्नित URL शामिल करें (defanged)",
    includeEvidence: "सबूत के उद्धरण शामिल करें", includeAnalysisId: "Analysis ID शामिल करें", copySummary: "सारांश कॉपी करें",
    emailIT: "IT टीम को ईमेल करें", itEmailLabel: "IT टीम का ईमेल पता", addItEmail: "इसे चालू करने के लिए IT ईमेल पता जोड़ें।",
    invalidItEmail: "सही ईमेल पता डालें।", copied: "कॉपी हो गया", truncated: "ईमेल ड्राफ्ट छोटा किया गया; पूरा पाठ पाने के लिए सारांश कॉपी करें।",
    officialChannels: "आधिकारिक रिपोर्टिंग चैनल", copy: "कॉपी करें", open: "खोलें", safetyTip: "अगर पैसे गए हैं, तो तुरंत 1930 पर कॉल करें और अपने बैंक से संपर्क करें।",
    linkAnatomy: "Link के हिस्से दिखाएँ", linkAnatomyHide: "Link के हिस्से छिपाएँ", linkAnatomyTitle: "Link के हिस्से", anatomyTextLabel: "Link पर लिखा है",
    anatomyParts: "हिस्से", anatomyScheme: "शुरुआत", anatomyUserinfo: "@ से पहले का text", anatomyHost: "Website का नाम",
    anatomyPort: "Number", anatomyPath: "Page", anatomyQuery: "और जानकारी", anatomyFragment: "Page का हिस्सा",
    anatomySchemeTip: "Scheme, colon से पहले लिखा होता है।", anatomyUserinfoTip: "यह text address में @ से पहले आता है।",
    anatomyHostTip: "यह @ के बाद website का नाम है। @ न हो तो यह पहला हिस्सा है।", anatomyPortTip: "Website के नाम के बाद colon से एक number आ सकता है।",
    anatomyPathTip: "यह हिस्सा website के नाम के बाद आता है।", anatomyQueryTip: "और जानकारी question mark के बाद आती है।", anatomyFragmentTip: "यह page का हिस्सा number sign के बाद आता है।",
    anatomyNoScheme: "नहीं दिया गया", anatomyNoDomain: "जाँच में इस link का website नाम नहीं मिला।",
    anatomyReportedDomain: "रिपोर्ट में website का नाम", anatomyReportedBy: "जाँच में मिला", anatomyEvidence: "ईमेल से:",
    anatomyDisplayOnly: "सिर्फ दिखाने के लिए", anatomyDecodedPath: "पढ़ने लायक page हिस्सा", anatomyShowFull: "पूरा दिखाएँ", anatomyShowLess: "कम दिखाएँ",
    anatomyNotWebLink: "यह website का link नहीं है", anatomyRaw: "पूरा link", anatomyUserinfoNote: "@ से पहले website का नाम नहीं होता। नाम @ के बाद आता है।",
    anatomyIpNote: "इस link में website के नाम की जगह एक number है।", anatomyPunycodeNote: "इस नाम में कुछ अक्षर खास तरीके से लिखे हैं।",
    anatomyHiddenNote: "छिपे निशान साफ़ चिह्नों से दिखाए गए हैं।", anatomyUnusualNote: "इस link में spaces, quotes या backslash हैं।",
    levelHeadlineLow: "हमें साफ़ चेतावनी के संकेत नहीं मिले। इससे ईमेल सुरक्षित साबित नहीं होता।",
    levelHeadlineMedium: "हमें कुछ चेतावनी के संकेत मिले। सावधान रहें।",
    levelHeadlineHigh: "हमें गंभीर चेतावनी के संकेत मिले। Link न खोलें, file न खोलें, जवाब न दें।",
    levelHeadlineCritical: "हमें कड़े चेतावनी के संकेत मिले। Link या file न खोलें, जवाब न दें, कोई जानकारी न बाँटें।",
    noResultLine: "कुछ जाँच नहीं हो सकीं ({n})। वे पूरी रिपोर्ट में दी गई हैं।",
    automatedCaveat: "यह अपने-आप हुई जाँच है, पक्का सबूत नहीं।", fromEmail: "ईमेल से:", whatMeans: "इसका मतलब", whatTodo: "आप क्या कर सकते हैं", emptyProblems: "यहाँ कोई समस्या नहीं मिली।",
    headerAuthFail: "भेजने वाले की पहचान की जाँच पास नहीं हुई।", headerRoutingReview: "ईमेल का रास्ता अजीब लग रहा है।",
    reportIntro: "यह पूरी तकनीकी रिपोर्ट है। इसे अपनी IT टीम या शिकायत केंद्र से साझा करें।",
    tabAll: "सभी", tabHeaders: "जाँच", tabUrls: "वेब पते", tabContent: "ईमेल के शब्द", problemGroups: "समस्याओं के हिस्से", downloadPdf: "PDF लें", runAnother: "दूसरी जाँच करें", warningSign: "चेतावनी का संकेत", showInEmail: "ईमेल में दिखाएँ", couldNotHighlight: "ईमेल का यह हिस्सा नहीं दिखा सके।", pdfDownloaded: "PDF डाउनलोड हो गई।", pdfFailed: "PDF डाउनलोड नहीं हो सकी।",
    bannerWarnings: "चेतावनी के संकेत मिले: {n}", bannerNone: "साफ़ चेतावनी के संकेत नहीं मिले",
    close: "बंद करें", copyFailed: "कॉपी नहीं हुआ। Preview text चुनकर कॉपी करें।", openFailed: "पेज नहीं खुल सका।"
  },
  mr: {
    emailScan: "ईमेल फिशिंग स्कॅन", backendUrl: "बॅकएंड URL", save: "जतन करा",
    scanEmail: "हा ईमेल स्कॅन करा", scanAgain: "पुन्हा स्कॅन करा", scannedAutomatically: "आपोआप तपासले · {time}", autoScanLabel: "ईमेल उघडल्यावर आपोआप तपासा", autoScanHelper: "उघडलेले ईमेल तुमच्या सर्व्हरकडे पाठवले जातात: {host}.", autoNoticeLocal: "आपोआप तपासणी सुरू आहे. उघडलेल्या ईमेलचे विश्लेषण तुमच्या संगणकावर होते.", autoNoticeRemote: "आपोआप तपासणी सुरू आहे. उघडलेले ईमेल {host} कडे पाठवले जातात.", clickGuard: "क्लिक गार्ड",
    guardDescription: "विश्लेषणात नोंदवलेला दुवा उघडण्यापूर्वी सूचना देते.",
    enableGuard: "क्लिक गार्ड सुरू करा", statusLow: "LOW", statusMedium: "MEDIUM",
    statusHigh: "HIGH", statusCritical: "CRITICAL", topReasons: "मुख्य कारणे",
    language: "भाषा", preferences: "भाषा आणि दिसण्याच्या सेटिंग्ज", clickGuardSettings: "क्लिक गार्ड सेटिंग्ज",
    severityLabel: "इशाऱ्याची पातळी", advancedDetails: "अधिक माहिती", advancedOff: "अधिक माहिती: बंद", advancedOn: "अधिक माहिती: सुरू",
    flaggedLinks: "या ईमेलमधील नोंदवलेले दुवे", noSummary: "सारांश उपलब्ध नाही.",
    noReasons: "विशिष्ट जोखीम कारणे नोंदवली नाहीत.", noFindings: "काही निष्कर्ष नोंदवले नाहीत.",
    urls: "URL निष्कर्ष", content: "मजकुरातील निष्कर्ष", authentication: "प्रमाणीकरण", limitations: "मर्यादा",
    routing: "ईमेलचा मार्ग", original: "बॅकएंड तपशील", evidence: "पुरावा",
    redirectStatus: "पुनर्निर्देशन स्थिती", simpleWords: "सोप्या शब्दांत", what: "याचा अर्थ",
    todo: "तुम्ही काय करू शकता", languageEnglish: "English", languageHindi: "हिन्दी",
    saved: "बॅकएंड URL जतन केला.", invalidUrl: "योग्य बॅकएंड URL द्या.",
    backendCredential: "लॉगिन माहिती नसलेला HTTP किंवा HTTPS बॅकएंड URL वापरा.",
    permissionDenied: "या बॅकएंडसाठी परवानगी मिळाली नाही.",
    backendUnreadable: "बॅकएंडकडून वाचता न येणारे उत्तर मिळाले", backendRequestFailed: "विनंती अयशस्वी",
    invalidResponse: "बॅकएंडकडून अवैध विश्लेषण उत्तर मिळाले.", backendUnavailable: "SuSo Shield बॅकएंडशी संपर्क झाला नाही.",
    reading: "उघडलेला ईमेल वाचत आहे…", analyzing: "ईमेलचे विश्लेषण सुरू आहे…", analysing: "विश्लेषण सुरू आहे…", stillWorking: "काम सुरू आहे…", scoreUnavailable: "गुण उपलब्ध नाहीत", gaugeAria: "100 पैकी जोखीम गुण {score}, स्तर {level}",
    levelLow: "कमी", levelMedium: "मध्यम", levelHigh: "उच्च", levelCritical: "अतिगंभीर", theme: "थीम", themeAuto: "आपोआप", themeLight: "फिकट", themeDark: "गडद", dismissBanner: "स्कॅनचा निकाल बंद करा", complete: "विश्लेषण पूर्ण झाले.",
    scanResult: "स्कॅनचा निकाल", showFull: "पूर्ण दाखवा", showLess: "कमी दाखवा",
    couldNotFindTab: "सक्रिय टॅब सापडला नाही.", openWebmail: "आधी Gmail किंवा Outlook Web उघडून ईमेल निवडा.",
    openEmail: "आधी ईमेल उघडा आणि पुन्हा प्रयत्न करा.", couldNotRead: "ईमेल वाचता आला नाही. तो पुन्हा उघडून प्रयत्न करा.",
    analysisFailed: "विश्लेषण विनंती अयशस्वी झाली.", couldNotScan: "ईमेल स्कॅन करता आला नाही.",
    warningTitle: "SuSo Shield: या दुव्याबद्दल सावध राहा", dialogLabel: "SuSo Shield दुवा सूचना",
    linkTextShows: "दुव्यावर असे लिहिले आहे:", linkGoesTo: "तो खरोखर येथे जातो:",
    goBack: "मागे जा", continueAnyway: "तरीही पुढे जा", copyLink: "दुवा कॉपी करा",
    languageMarathi: "मराठी", rememberSenders: "या डिव्हाइसवर पाठवणारे लक्षात ठेवा",
    rememberSendersNote: "या डिव्हाइसवर पाठवणाऱ्याचे नाव आणि जुने इशारा स्तर जतन होतात.",
    senderHistory: "या पाठवणाऱ्याच्या आधीच्या तपासण्या",
    memoryFirst: "या ब्राउझरमध्ये या पाठवणाऱ्याची ही पहिली तपासणी आहे.",
    memoryEarlier: "या ब्राउझरमध्ये तुम्ही या पाठवणाऱ्याचे {n} जुने ईमेल तपासले आहेत.",
    memoryBreakdown: "आधीचे स्तर: {levels}", memoryPriorHigh: "या पाठवणाऱ्याच्या आधीच्या ईमेलचा स्तर असा होता: {levels}.",
    memoryLimit: "इथे फक्त या ब्राउझरमधील तपासण्या दिसतात. पाठवणाऱ्याचे नाव आणि पत्ता बनावट असू शकतात.",
    forgetSender: "हा पाठवणारा विसरा", clearSenderHistory: "पाठवणाऱ्यांचा इतिहास पुसा", confirmClear: "संपूर्ण इतिहास पुसायचा?",
    confirmClearYes: "पुसण्याची खात्री करा", cancel: "रद्द करा", reportThis: "याची नोंद करा", reportTitle: "अहवालाचा सारांश",
    includeSender: "पाठवणाऱ्याचा पत्ता समाविष्ट करा", includeSubject: "विषय समाविष्ट करा", includeUrls: "नोंदवलेले URL समाविष्ट करा (defanged)",
    includeEvidence: "पुराव्याचे उद्धरण समाविष्ट करा", includeAnalysisId: "Analysis ID समाविष्ट करा", copySummary: "सारांश कॉपी करा",
    emailIT: "IT टीमला ईमेल करा", itEmailLabel: "IT टीमचा ईमेल पत्ता", addItEmail: "हे सुरू करण्यासाठी IT ईमेल पत्ता जोडा.",
    invalidItEmail: "वैध ईमेल पत्ता द्या.", copied: "कॉपी झाले", truncated: "ईमेल मसुदा लहान केला; पूर्ण मजकूरासाठी सारांश कॉपी करा.",
    officialChannels: "अधिकृत तक्रार मार्ग", copy: "कॉपी करा", open: "उघडा", safetyTip: "पैसे गेले असल्यास लगेच 1930 वर फोन करा आणि बँकेशी संपर्क साधा.",
    linkAnatomy: "दुव्याचे भाग दाखवा", linkAnatomyHide: "दुव्याचे भाग लपवा", linkAnatomyTitle: "दुव्याचे भाग", anatomyTextLabel: "दुव्यावर असे लिहिले आहे",
    anatomyParts: "भाग", anatomyScheme: "सुरुवात", anatomyUserinfo: "@ आधीचा मजकूर", anatomyHost: "वेबसाइटचे नाव",
    anatomyPort: "क्रमांक", anatomyPath: "पान", anatomyQuery: "अधिक माहिती", anatomyFragment: "पानाचा भाग",
    anatomySchemeTip: "प्रोटोकॉल colon च्या आधी लिहिलेला असतो.", anatomyUserinfoTip: "हा मजकूर पत्त्यात @ च्या आधी असतो.",
    anatomyHostTip: "हे @ नंतरचे वेबसाइटचे नाव आहे. @ नसेल तर हा पहिला भाग असतो.", anatomyPortTip: "वेबसाइटच्या नावानंतर colon ने क्रमांक येऊ शकतो.",
    anatomyPathTip: "हा भाग वेबसाइटच्या नावानंतर येतो.", anatomyQueryTip: "अधिक माहिती question mark नंतर येते.", anatomyFragmentTip: "पानाचा हा भाग number sign नंतर येतो.",
    anatomyNoScheme: "दिलेली नाही", anatomyNoDomain: "विश्लेषणाने या दुव्यासाठी डोमेन नोंदवले नाही.",
    anatomyReportedDomain: "अहवालातील वेबसाइटचे नाव", anatomyReportedBy: "तपासणीत आढळले", anatomyEvidence: "ईमेलमधून:",
    anatomyDisplayOnly: "फक्त दाखवण्यासाठी", anatomyDecodedPath: "वाचता येणारा पानाचा भाग", anatomyShowFull: "पूर्ण दाखवा", anatomyShowLess: "कमी दाखवा",
    anatomyNotWebLink: "हा वेबसाइटचा दुवा नाही", anatomyRaw: "पूर्ण दुवा", anatomyUserinfoNote: "@ आधी वेबसाइटचे नाव नसते. ते @ नंतर येते.",
    anatomyIpNote: "या दुव्यात वेबसाइटच्या नावाऐवजी क्रमांक आहे.", anatomyPunycodeNote: "या नावात काही अक्षरे खास पद्धतीने लिहिली आहेत.",
    anatomyHiddenNote: "लपलेली चिन्हे स्पष्ट खुणांनी दाखवली आहेत.", anatomyUnusualNote: "या दुव्यात मोकळ्या जागा, अवतरणचिन्हे किंवा तिरकी रेघ आहे.",
    levelHeadlineLow: "ठळक इशारे आढळले नाहीत. याचा अर्थ ईमेल सुरक्षित आहे याची खात्री नाही.",
    levelHeadlineMedium: "काही इशारे आढळले. सावध राहा.",
    levelHeadlineHigh: "गंभीर इशारे आढळले. दुवे किंवा फाइल उघडू नका आणि उत्तर देऊ नका.",
    levelHeadlineCritical: "तीव्र इशारे आढळले. दुवे किंवा फाइल उघडू नका, उत्तर देऊ नका, माहिती देऊ नका.",
    noResultLine: "काही तपासण्या होऊ शकल्या नाहीत ({n}). त्यांची माहिती पूर्ण अहवालात आहे.",
    automatedCaveat: "ही संगणकाने केलेली तपासणी आहे; पुरावा नाही.", fromEmail: "ईमेलमधून:", whatMeans: "याचा अर्थ", whatTodo: "तुम्ही काय करू शकता", emptyProblems: "इथे समस्या आढळल्या नाहीत.",
    headerAuthFail: "पाठवणाऱ्याची ओळख तपासली गेली नाही.", headerRoutingReview: "ईमेलचा प्रवास विचित्र वाटतो.",
    reportIntro: "हा संपूर्ण तांत्रिक अहवाल आहे. तो तुमच्या IT टीमला किंवा तक्रार केंद्राला पाठवा.",
    tabAll: "सर्व", tabHeaders: "तपासण्या", tabUrls: "वेब पत्ते", tabContent: "ईमेलमधील शब्द", problemGroups: "समस्यांचे भाग", downloadPdf: "PDF मिळवा", runAnother: "दुसरी तपासणी करा", warningSign: "इशारा", showInEmail: "ईमेलमध्ये दाखवा", couldNotHighlight: "ईमेलचा हा भाग दाखवता आला नाही.", pdfDownloaded: "PDF उतरवली.", pdfFailed: "PDF उतरवता आली नाही.",
    bannerWarnings: "इशाऱ्यांची संख्या: {n}", bannerNone: "ठळक इशारे आढळले नाहीत",
    close: "बंद करा", copyFailed: "कॉपी करता आले नाही. Preview मधील मजकूर निवडून कॉपी करा.", openFailed: "पृष्ठ उघडता आले नाही."
  }
};

const LANGUAGES = ["en", "hi", "mr"];
const EXPLANATIONS = {
  en: {
    MALFORMED_URL: { title: "Link could not be read", what: "This link is written in an unusual way.", todo: "Do not open it. Ask someone you trust first." },
    IP_LITERAL_HOST: { title: "Link uses a number", what: "A number in place of a website name can hide who runs the site.", todo: "Do not enter a password or pay. Open the company's known website." },
    DECEPTIVE_USERINFO: { title: "Extra words in the link", what: "Words before the website name can hide where a link goes.", todo: "Do not open it. Use the company's known website or phone number." },
    LOOKALIKE_DOMAIN: { title: "Website name looks familiar", what: "A changed spelling can make a website look like one you know.", todo: "Check the name. Open a website you already trust." },
    PUNYCODE_DOMAIN: { title: "Website name has odd letters", what: "Some letters can look normal but be written in a different way.", todo: "Do not sign in here. Open the service from its known website." },
    EXCESSIVE_SUBDOMAINS: { title: "Link has many name parts", what: "Many name parts can hide the main website name.", todo: "Pause. Ask someone you trust to check the website name." },
    SUSPICIOUS_REDIRECT_PARAM: { title: "Link may go somewhere else", what: "This link may send you to a different place. We did not check that place.", todo: "Do not open it. Find the service through its known website." },
    URL_SHORTENER: { title: "Short link", what: "A short link hides the full web address.", todo: "Do not open a short link you did not expect. Ask the sender another way." },
    VERY_LONG_PATH: { title: "Very long link", what: "A long web address can be hard to check.", todo: "Do not share personal or payment details after opening an unexpected link." },
    MANY_ENCODED_CHARACTERS: { title: "Link has hard-to-read parts", what: "Some parts of this web address are hard to read.", todo: "Type a website address you trust instead of opening this link." },
    DISPLAYED_LINK_MISMATCH: { title: "Link words and place differ", what: "The words on a link can name a different website from where it goes.", todo: "Ignore the link words. Open the company's known website." },
    CREDENTIAL_REQUEST: { title: "It asks for sign-in details", what: "A message asking for a password or code may try to get your private details.", todo: "Never share passwords or codes by email. Call the company using a known number." },
    URGENCY: { title: "It asks you to hurry", what: "Rush messages can make people skip checks.", todo: "Pause first. Check with someone you trust before you act." },
    THREATENING_LANGUAGE: { title: "It uses threats", what: "Threats can scare you into acting fast.", todo: "Do not use the email's contact details. Find the company another way." },
    PAYMENT_REQUEST: { title: "It asks for money", what: "A surprise request to pay or send money may be a warning sign.", todo: "Call the company using a number you already trust." },
    ACCOUNT_VERIFICATION: { title: "It asks you to check an account", what: "This request may try to get your private details.", todo: "Do not share details from an email link. Open the service's known website." },
    IMPERSONATION_INDICATOR: { title: "It sounds like a help team", what: "A message can sound familiar even when the sender is unknown.", todo: "Call the company using a number you already trust." },
    SUSPICIOUS_ATTACHMENT: { title: "Be careful with this file", what: "Some files can harm your device, especially if they ask you to enable extra tools.", todo: "Do not open an unexpected file. Ask someone you trust first." },
    AUTH_FAIL: { title: "Sender identity check", what: "The sender's identity check did not pass.", todo: "Do not trust this email by itself. Check with the sender another way." },
    ROUTING_REVIEW: { title: "Odd email travel path", what: "The email seems to have taken an unusual path.", todo: "Check with the sender another way before you act." },
    FALLBACK: { title: "Warning sign", what: "This may be a warning sign. Be careful.", todo: "Pause and ask someone you trust before you act." }
  },
  hi: {
    MALFORMED_URL: { title: "Link समझ नहीं आया", what: "यह link कुछ अलग तरह से लिखा है।", todo: "इसे न खोलें। पहले किसी भरोसेमंद व्यक्ति से पूछें।" },
    IP_LITERAL_HOST: { title: "Link में नंबर है", what: "Website के नाम की जगह नंबर होने से चलाने वाले का पता नहीं चलता।", todo: "Password न दें और पैसे न भरें। कंपनी की जानी-पहचानी website खोलें।" },
    DECEPTIVE_USERINFO: { title: "Link में आगे के शब्द", what: "Website के नाम से पहले के शब्द असली जगह छिपा सकते हैं।", todo: "इसे न खोलें। कंपनी की जानी-पहचानी website या नंबर से जाँचें।" },
    LOOKALIKE_DOMAIN: { title: "Website का नाम मिलता है", what: "बदली हुई spelling से website जानी-पहचानी लग सकती है।", todo: "नाम जाँचें। पहले से भरोसेमंद website खोलें।" },
    PUNYCODE_DOMAIN: { title: "नाम के अक्षर अजीब हैं", what: "कुछ अक्षर आम दिखते हैं, पर वे अलग तरह से लिखे होते हैं।", todo: "यहाँ sign in न करें। जानी-पहचानी website खोलें।" },
    EXCESSIVE_SUBDOMAINS: { title: "Link में नाम के कई भाग", what: "कई भाग असली website का नाम छिपा सकते हैं।", todo: "रुकें। किसी भरोसेमंद व्यक्ति से website का नाम जाँचें।" },
    SUSPICIOUS_REDIRECT_PARAM: { title: "Link कहीं और जा सकता है", what: "यह link आपको दूसरी जगह भेज सकता है। हमने वह जगह नहीं जाँची।", todo: "इसे न खोलें। जानी-पहचानी website से service ढूँढें।" },
    URL_SHORTENER: { title: "छोटा link", what: "छोटे link में पूरा web address नहीं दिखता।", todo: "अनजाना छोटा link न खोलें। Sender से किसी और तरीके से पूछें।" },
    VERY_LONG_PATH: { title: "बहुत लंबा link", what: "लंबा web address जाँचना मुश्किल हो सकता है।", todo: "अनजाना link खोलने के बाद निजी या payment जानकारी न दें।" },
    MANY_ENCODED_CHARACTERS: { title: "Link के कुछ भाग पढ़ना कठिन", what: "इस web address के कुछ भाग पढ़ना कठिन है।", todo: "इस link की जगह भरोसेमंद website का पता लिखें।" },
    DISPLAYED_LINK_MISMATCH: { title: "Link के शब्द और जगह अलग", what: "Link के शब्द एक website बता सकते हैं, पर वह कहीं और जा सकता है।", todo: "शब्दों पर भरोसा न करें। कंपनी की जानी-पहचानी website खोलें।" },
    CREDENTIAL_REQUEST: { title: "यह sign-in जानकारी माँगता है", what: "Password या code माँगने वाला संदेश आपकी निजी जानकारी लेना चाह सकता है।", todo: "Email पर password या code न दें। कंपनी को जाने-पहचाने नंबर पर बुलाएँ।" },
    URGENCY: { title: "जल्दी करने को कहता है", what: "जल्दी का दबाव लोगों से बिना जाँच काम करवा सकता है।", todo: "पहले रुकें। कदम उठाने से पहले किसी भरोसेमंद व्यक्ति से पूछें।" },
    THREATENING_LANGUAGE: { title: "धमकी देता है", what: "धमकी आपको डराकर जल्दी काम करवा सकती है।", todo: "Email में दिए पते पर बात न करें। कंपनी को किसी और तरीके से खोजें।" },
    PAYMENT_REQUEST: { title: "पैसे माँगता है", what: "अचानक पैसे माँगना चेतावनी का संकेत हो सकता है।", todo: "कंपनी को जाने-पहचाने नंबर पर बुलाएँ।" },
    ACCOUNT_VERIFICATION: { title: "खाता जाँचने को कहता है", what: "यह माँग आपकी निजी जानकारी लेने की कोशिश हो सकती है।", todo: "Email link पर जानकारी न दें। जानी-पहचानी website खोलें।" },
    IMPERSONATION_INDICATOR: { title: "Help team जैसा लगता है", what: "संदेश जाना-पहचाना लग सकता है, पर भेजने वाला अनजान हो सकता है।", todo: "कंपनी को जाने-पहचाने नंबर पर बुलाएँ।" },
    SUSPICIOUS_ATTACHMENT: { title: "इस file से सावधान रहें", what: "कुछ files आपके device को नुकसान पहुँचा सकती हैं।", todo: "अनजानी file न खोलें। पहले किसी भरोसेमंद व्यक्ति से पूछें।" },
    AUTH_FAIL: { title: "भेजने वाले की पहचान जाँच", what: "भेजने वाले की पहचान जाँच पास नहीं हुई।", todo: "सिर्फ इस email पर भरोसा न करें। भेजने वाले से किसी और तरीके से पूछें।" },
    ROUTING_REVIEW: { title: "ईमेल का अजीब रास्ता", what: "ईमेल का रास्ता कुछ अजीब लगता है।", todo: "कुछ करने से पहले भेजने वाले से किसी और तरीके से पूछें।" },
    FALLBACK: { title: "चेतावनी का संकेत", what: "यह चेतावनी का संकेत हो सकता है। सावधान रहें।", todo: "रुकें और कुछ करने से पहले किसी भरोसेमंद व्यक्ति से पूछें।" }
  },
  mr: {
    MALFORMED_URL: { title: "दुवा समजला नाही", what: "हा दुवा वेगळ्या पद्धतीने लिहिला आहे.", todo: "तो उघडू नका. आधी विश्वासू व्यक्तीला विचारा." },
    IP_LITERAL_HOST: { title: "दुव्यात क्रमांक आहे", what: "वेबसाइटच्या नावाऐवजी क्रमांक असल्याने ती कोण चालवते हे कळत नाही.", todo: "पासवर्ड देऊ नका, पैसे भरू नका. कंपनीची ओळखीची वेबसाइट उघडा." },
    DECEPTIVE_USERINFO: { title: "दुव्यात सुरुवातीला जास्त शब्द", what: "वेबसाइटच्या नावाआधीचे शब्द तो कुठे जातो हे लपवू शकतात.", todo: "तो उघडू नका. कंपनीची ओळखीची वेबसाइट किंवा फोन वापरून खात्री करा." },
    LOOKALIKE_DOMAIN: { title: "वेबसाइटचे नाव ओळखीचे वाटते", what: "बदललेल्या अक्षरांमुळे वेबसाइट ओळखीची वाटू शकते.", todo: "नाव तपासा. आधीपासून विश्वास असलेली वेबसाइट उघडा." },
    PUNYCODE_DOMAIN: { title: "नावातील अक्षरे वेगळी आहेत", what: "काही अक्षरे नेहमीसारखी दिसतात, पण ती वेगळ्या प्रकारे लिहिलेली असतात.", todo: "इथे साइन इन करू नका. ओळखीची वेबसाइट उघडा." },
    EXCESSIVE_SUBDOMAINS: { title: "दुव्यात नावाचे अनेक भाग", what: "अनेक भागांमुळे वेबसाइटचे खरे नाव लपून राहू शकते.", todo: "थांबा. विश्वासू व्यक्तीला वेबसाइटचे नाव तपासायला सांगा." },
    SUSPICIOUS_REDIRECT_PARAM: { title: "दुवा दुसरीकडे जाऊ शकतो", what: "हा दुवा तुम्हाला दुसरीकडे पाठवू शकतो. ती जागा आम्ही तपासली नाही.", todo: "तो उघडू नका. ओळखीच्या वेबसाइटवरून सेवा शोधा." },
    URL_SHORTENER: { title: "लहान दुवा", what: "लहान दुव्यात पूर्ण वेब पत्ता दिसत नाही.", todo: "अनपेक्षित लहान दुवा उघडू नका. पाठवणाऱ्याला दुसऱ्या मार्गाने विचारा." },
    VERY_LONG_PATH: { title: "खूप लांब दुवा", what: "लांब वेब पत्ता तपासणे कठीण असते.", todo: "अनपेक्षित दुवा उघडल्यानंतर वैयक्तिक किंवा पैशांची माहिती देऊ नका." },
    MANY_ENCODED_CHARACTERS: { title: "दुव्यातील काही भाग वाचणे कठीण", what: "या वेब पत्त्याचे काही भाग वाचणे कठीण आहे.", todo: "हा दुवा उघडण्याऐवजी विश्वासू वेबसाइटचा पत्ता स्वतः लिहा." },
    DISPLAYED_LINK_MISMATCH: { title: "दुव्याचे शब्द आणि ठिकाण वेगळे", what: "दुव्यावरील शब्द एका वेबसाइटचे नाव सांगतात, पण तो दुसरीकडे जाऊ शकतो.", todo: "त्या शब्दांवर विसंबू नका. कंपनीची ओळखीची वेबसाइट उघडा." },
    CREDENTIAL_REQUEST: { title: "साइन इनची माहिती मागितली", what: "पासवर्ड किंवा कोड मागणारा संदेश तुमची खासगी माहिती घेऊ शकतो.", todo: "ईमेलवर पासवर्ड किंवा कोड देऊ नका. कंपनीला ओळखीच्या क्रमांकावर फोन करा." },
    URGENCY: { title: "घाई करायला सांगतो", what: "घाईचा दबाव लोकांकडून तपास न करता कृती करवून घेऊ शकतो.", todo: "आधी थांबा. काही करण्याआधी विश्वासू व्यक्तीला विचारा." },
    THREATENING_LANGUAGE: { title: "धमकी देतो", what: "धमकीमुळे तुम्ही घाबरून घाईत कृती करू शकता.", todo: "ईमेलमधील संपर्क वापरू नका. कंपनीशी दुसऱ्या मार्गाने संपर्क करा." },
    PAYMENT_REQUEST: { title: "पैसे मागतो", what: "अचानक पैसे मागणे हा इशारा असू शकतो.", todo: "कंपनीला ओळखीच्या क्रमांकावर फोन करा." },
    ACCOUNT_VERIFICATION: { title: "खाते तपासायला सांगतो", what: "या मागणीतून तुमची खासगी माहिती घेतली जाऊ शकते.", todo: "ईमेलमधील दुव्यावर माहिती देऊ नका. ओळखीची वेबसाइट उघडा." },
    IMPERSONATION_INDICATOR: { title: "मदत-केंद्रासारखे वाटते", what: "संदेश ओळखीचा वाटू शकतो, पण पाठवणारा अनोळखी असू शकतो.", todo: "कंपनीला ओळखीच्या क्रमांकावर फोन करा." },
    SUSPICIOUS_ATTACHMENT: { title: "या फाइलबद्दल सावध राहा", what: "काही फाइल्समुळे तुमच्या उपकरणाला इजा होऊ शकते.", todo: "अनपेक्षित फाइल उघडू नका. आधी विश्वासू व्यक्तीला विचारा." },
    AUTH_FAIL: { title: "पाठवणाऱ्याची ओळख तपासणी", what: "पाठवणाऱ्याची ओळख तपासणी पास झाली नाही.", todo: "फक्त या ईमेलवर विसंबू नका. पाठवणाऱ्याला दुसऱ्या मार्गाने विचारा." },
    ROUTING_REVIEW: { title: "ईमेलचा प्रवास विचित्र", what: "ईमेलचा प्रवास नेहमीपेक्षा वेगळा वाटतो.", todo: "काही करण्याआधी पाठवणाऱ्याला दुसऱ्या मार्गाने विचारा." },
    FALLBACK: { title: "इशारा", what: "हा इशारा असू शकतो. सावध राहा.", todo: "थांबा आणि काही करण्याआधी विश्वासू व्यक्तीला विचारा." }
  }
};

const GLOSSARY = {
  authStatus: {
    PASS: { en: "A trusted receiver reported a pass.", hi: "भरोसेमंद receiver ने pass बताया।", mr: "विश्वासार्ह प्राप्तकर्ता यंत्रणेने तपासणी यशस्वी झाल्याचे नोंदवले." },
    FAIL: { en: "A trusted receiver reported a failure.", hi: "भरोसेमंद receiver ने failure बताया।", mr: "विश्वासार्ह प्राप्तकर्ता यंत्रणेने तपासणी अयशस्वी झाल्याचे नोंदवले." },
    NOT_FOUND: { en: "No result was available, which is not the same as a failure.", hi: "कोई नतीजा उपलब्ध नहीं था; इसका मतलब failure नहीं है।", mr: "निकाल उपलब्ध नाही; याचा अर्थ तपासणी अयशस्वी झाली असा नाही." },
    NOT_VERIFIED: { en: "This result came from the email itself, so it cannot be trusted as proof.", hi: "यह नतीजा email के अंदर से आया है, इसलिए इसे पक्का सबूत नहीं मान सकते।", mr: "हा तपशील ईमेलमधूनच मिळाला आहे; स्वतंत्र खात्री नसल्याने तो पुरावा मानता येत नाही." },
    ERROR: { en: "The result could not be analyzed.", hi: "इस नतीजे का विश्लेषण नहीं हो पाया।", mr: "या तपशीलाचे विश्लेषण करता आले नाही." }
  },
  authSource: {
    TRUSTED_RECEIVER: { en: "Reported by a trusted receiving system.", hi: "भरोसेमंद receiving system ने बताया।", mr: "विश्वासार्ह प्राप्तकर्ता प्रणालीकडून ही माहिती मिळाली." },
    UPLOADED_HEADER: { en: "Taken from the email header and not independently verified.", hi: "Email header से मिला; अलग से जाँचा नहीं गया।", mr: "ही माहिती ईमेलच्या header मधून घेतली आहे; स्वतंत्र पडताळणी झालेली नाही." },
    UNAVAILABLE: { en: "No trusted source was available.", hi: "भरोसेमंद source उपलब्ध नहीं था।", mr: "विश्वासार्ह स्रोत उपलब्ध नव्हता." }
  },
  routingStatus: {
    NORMAL: { en: "No routing inconsistency was reported.", hi: "रास्ते में कोई गड़बड़ी नहीं बताई गई।", mr: "ईमेलच्या प्रवासात विसंगती नोंदवली नाही." },
    REVIEW: { en: "Some routing details need a closer look.", hi: "ईमेल के रास्ते की कुछ जानकारी फिर से जाँचनी चाहिए।", mr: "ईमेलच्या प्रवासातील काही तपशील पुन्हा तपासणे गरजेचे आहे." },
    NOT_FOUND: { en: "No result was available, which is not the same as a failure.", hi: "कोई नतीजा उपलब्ध नहीं था; इसका मतलब failure नहीं है।", mr: "माहिती उपलब्ध नाही; याचा अर्थ काही चूक झाली असा नाही." },
    ERROR: { en: "The routing details could not be analyzed.", hi: "ईमेल के रास्ते की जानकारी का विश्लेषण नहीं हो पाया।", mr: "ईमेलच्या प्रवासाचे तपशील तपासता आले नाहीत." }
  },
  severity: {
    LOW: { en: "Lower priority warning sign.", hi: "कम प्राथमिकता वाला चेतावनी संकेत।", mr: "कमी प्राधान्याचा इशारा." },
    MEDIUM: { en: "A warning sign that deserves care.", hi: "ध्यान देने योग्य चेतावनी संकेत।", mr: "काळजीपूर्वक लक्ष देण्यासारखा इशारा." },
    HIGH: { en: "A stronger warning sign; take care before acting.", hi: "ज़्यादा गंभीर चेतावनी संकेत; कदम उठाने से पहले जाँचें।", mr: "गंभीर इशारा; काही करण्याआधी नीट तपासून घ्या." }
  },
  riskLevel: {
    LOW: { en: "The analysis reported a lower risk level.", hi: "विश्लेषण में कम risk level बताया गया।", mr: "विश्लेषणात जोखीम पातळी कमी नोंदवली आहे." },
    MEDIUM: { en: "The analysis reported a medium risk level.", hi: "विश्लेषण में medium risk level बताया गया।", mr: "विश्लेषणात जोखीम पातळी मध्यम नोंदवली आहे." },
    HIGH: { en: "The analysis reported a high risk level.", hi: "विश्लेषण में high risk level बताया गया।", mr: "विश्लेषणात जोखीम पातळी उच्च नोंदवली आहे." },
    CRITICAL: { en: "The analysis reported a critical risk level.", hi: "विश्लेषण में critical risk level बताया गया।", mr: "विश्लेषणात जोखीम पातळी अतिगंभीर नोंदवली आहे." }
  },
  redirectStatus: {
    NOT_CHECKED_OFFLINE: { en: "The link destination was not checked.", hi: "Link का destination जाँचा नहीं गया।", mr: "दुव्याचे ठिकाण तपासलेले नाही." },
    OFFLINE_FIXTURE: { en: "This matched an offline example; the link was not visited.", hi: "यह offline example से मिला; link खोला नहीं गया।", mr: "हा नमुना offline उदाहरणाशी जुळला; दुवा उघडलेला नाही." },
    UNVERIFIED: { en: "The link destination was not checked.", hi: "Link का destination जाँचा नहीं गया।", mr: "दुव्याच्या ठिकाणाची पडताळणी झालेली नाही." }
  }
};

(() => {
  let lang = "en";
  let plainMode = true;
  let advancedView = false;
  const ready = new Promise((resolve) => {
    try {
      chrome.storage.local.get({ lang: "en", plainMode: true, advancedView: false }, (values) => {
        lang = LANGUAGES.includes(values.lang) ? values.lang : "en";
        plainMode = values.plainMode !== false;
        advancedView = values.advancedView === true;
        resolve();
      });
    } catch { resolve(); }
  });
  try {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local") return;
      if (changes.lang) lang = LANGUAGES.includes(changes.lang.newValue) ? changes.lang.newValue : "en";
      if (changes.plainMode) plainMode = changes.plainMode.newValue !== false;
      if (changes.advancedView) advancedView = changes.advancedView.newValue === true;
    });
  } catch { }
  function t(key, values = {}) {
    const template = STRINGS[lang]?.[key] ?? STRINGS.en?.[key] ?? String(key || "");
    return template.replace(/\{([^}]+)\}/g, (_match, name) => String(values[name] ?? `{${name}}`));
  }
  function explain(findingType) {
    const localized = EXPLANATIONS[lang] || {};
    const english = EXPLANATIONS.en || {};
    if (Object.hasOwn(localized, findingType)) return localized[findingType];
    if (Object.hasOwn(english, findingType)) return english[findingType];
    return localized.FALLBACK || english.FALLBACK;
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
  function getAdvancedView() { return advancedView; }
  function setAdvancedView(value) {
    advancedView = value === true;
    try { chrome.storage.local.set({ advancedView }); } catch { }
    return advancedView;
  }
  globalThis.SuSoI18n = { ready, t, explain, glossary, getLang, setLang, getPlainMode, setPlainMode, getAdvancedView, setAdvancedView, STRINGS, LANGUAGES, EXPLANATIONS, GLOSSARY };
})();
