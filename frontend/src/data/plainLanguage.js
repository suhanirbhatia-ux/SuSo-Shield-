export const ADVANCED_DEFAULT = false;

export function isAdvancedMode() {
  try {
    if (typeof window !== 'undefined' && window.location) {
      const params = new URLSearchParams(window.location.search);
      if (params.get('advanced') === '1') {
        return true;
      }
    }
  } catch {
    // ignore
  }
  return ADVANCED_DEFAULT;
}

export const PLAIN = {
  en: {
    headlines: {
      LOW: 'We did not find clear warning signs. This does not guarantee the email is safe.',
      MEDIUM: 'We found some warning signs. Be careful.',
      HIGH: 'We found serious warning signs. Do not click links, open files or reply.',
      CRITICAL:
        'We found strong warning signs. Do not click links, open files, reply or share any details.',
    },
    noResultLine: (n) =>
      `Some checks could not be done (${n}). They are listed in the full report.`,
    notProofLine: 'This is an automated check, not proof.',
    fullReportLine: 'The full report (PDF) lists every check and its result.',
    labels: {
      fromEmail: 'From the email:',
      whatThisMeans: 'What this means',
      whatYouCanDo: 'What you can do',
      downloadPdf: 'Download full report (PDF)',
      showLinkParts: 'Show link parts',
      hideLinkParts: 'Hide link parts',
    },
    emptyStates: {
      section: 'No problems found here.',
    },
    headerProblems: {
      AUTH_FAIL: {
        title: 'Sender check failed',
        what: 'This email failed a sender check. Someone else may have sent it.',
        todo: 'Do not trust this email right away. Check with the sender another way.',
      },
      ROUTING_REVIEW: {
        title: 'Unusual email path',
        what: 'This email took an unusual path to reach you. That can be a warning sign.',
        todo: 'Be careful before you reply or click any link.',
      },
    },
    findings: {
      URGENCY_LANGUAGE: {
        title: 'Rushes you to act fast',
        what: 'This email pushes you to act right away. Scam emails often rush you.',
        todo: 'Slow down and check with the company using their official app or website.',
      },
      CREDENTIAL_REQUEST: {
        title: 'Asks for your password or code',
        what: 'This email asks for your password, PIN, or code. Real companies rarely ask this.',
        todo: 'Never share your password or code by email.',
      },
      SUSPICIOUS_LINK: {
        title: 'Link looks risky',
        what: 'This link points to a web address that looks risky.',
        todo: 'Do not click this link. Open the official website yourself instead.',
      },
      LINK_MISMATCH: {
        title: 'Link text does not match the web address',
        what: 'The text says one web address, but the link goes somewhere else.',
        todo: 'Do not click this link. Type the real web address yourself.',
      },
      SHORTENED_URL: {
        title: 'Shortened link hides the web address',
        what: 'This link hides where it really goes. You cannot see the real web address.',
        todo: 'Do not click shortened links from people you do not know.',
      },
      IP_URL: {
        title: 'Link uses numbers instead of a name',
        what: 'This link uses raw numbers instead of a normal web name.',
        todo: 'Do not click this link.',
      },
      PUNYCODE_URL: {
        title: 'Link uses look-alike letters',
        what: 'This web address uses special letters that can look like another site.',
        todo: 'Do not click this link. Check the real web address carefully.',
      },
      BRAND_IMPERSONATION: {
        title: 'Pretends to be a known company',
        what: 'This email looks like a known company, but the details do not match.',
        todo: 'Contact the company through their official website or phone number.',
      },
      FINANCIAL_REQUEST: {
        title: 'Asks for money or payment',
        what: 'This email asks you to send money or pay a bill.',
        todo: 'Check with the sender by phone before you pay anything.',
      },
      ATTACHMENT_RISK: {
        title: 'File may be unsafe',
        what: 'This email mentions a file type that can harm your device.',
        todo: 'Do not open or download the file unless you are sure it is safe.',
      },
    },
    fallback: {
      title: 'Warning sign found',
      what: 'Our check found a warning sign in this part of the email.',
      todo: 'Be careful. Do not click links, open files, or share your details.',
    },
  },
};

export function plainFor(findingType, lang = 'en') {
  const dict = PLAIN[lang] || PLAIN.en;
  if (typeof findingType === 'string' && dict.findings[findingType]) {
    return dict.findings[findingType];
  }
  return dict.fallback;
}
