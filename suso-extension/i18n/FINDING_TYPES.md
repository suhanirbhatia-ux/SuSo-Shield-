# Finding type inventory

This inventory was read from the URL and content analyzers. Routing findings are
fixed strings in `header_analyzer.py`, not `finding_type` values, so their fixed
wording is listed separately below.

| finding_type | source file | emitted by |
| --- | --- | --- |
| MALFORMED_URL | `backend/app/modules/url_analyzer.py` | `analyze_urls` |
| IP_LITERAL_HOST | `backend/app/modules/url_analyzer.py` | `analyze_urls` |
| DECEPTIVE_USERINFO | `backend/app/modules/url_analyzer.py` | `analyze_urls` |
| LOOKALIKE_DOMAIN | `backend/app/modules/url_analyzer.py` | `analyze_urls` |
| PUNYCODE_DOMAIN | `backend/app/modules/url_analyzer.py` | `analyze_urls` |
| EXCESSIVE_SUBDOMAINS | `backend/app/modules/url_analyzer.py` | `analyze_urls` |
| SUSPICIOUS_REDIRECT_PARAM | `backend/app/modules/url_analyzer.py` | `analyze_urls` |
| URL_SHORTENER | `backend/app/modules/url_analyzer.py` | `analyze_urls` |
| VERY_LONG_PATH | `backend/app/modules/url_analyzer.py` | `analyze_urls` |
| MANY_ENCODED_CHARACTERS | `backend/app/modules/url_analyzer.py` | `analyze_urls` |
| DISPLAYED_LINK_MISMATCH | `backend/app/modules/url_analyzer.py` | `analyze_urls` |
| CREDENTIAL_REQUEST | `backend/app/modules/content_analyzer.py` | `analyze_content` |
| URGENCY | `backend/app/modules/content_analyzer.py` | `analyze_content` |
| THREATENING_LANGUAGE | `backend/app/modules/content_analyzer.py` | `analyze_content` |
| PAYMENT_REQUEST | `backend/app/modules/content_analyzer.py` | `analyze_content` |
| ACCOUNT_VERIFICATION | `backend/app/modules/content_analyzer.py` | `analyze_content` |
| IMPERSONATION_INDICATOR | `backend/app/modules/content_analyzer.py` | `analyze_content` |
| SUSPICIOUS_ATTACHMENT | `backend/app/modules/content_analyzer.py` | `analyze_content` |

## Fixed routing wording

`backend/app/modules/header_analyzer.py` emits these routing details:

- `No Received routing headers are available.`
- `One or more routing indicators need manual review.`
- `No routing inconsistencies were detected in the uploaded headers.`
- `Routing headers could not be analyzed safely.`

Routing findings may also include dynamic host names, IP details, or hop numbers;
the extension displays those backend strings verbatim and adds general guidance.
