export const SAMPLE_EMAILS = [
  {
    id: 'benign',
    label: 'Benign Team Update',
    raw: `From: alex.rivera@example.com
To: team@example.com
Subject: Weekly Sprint Sync Notes - Thursday
Date: Tue, 15 Dec 2026 09:30:00 +0000
MIME-Version: 1.0
Content-Type: text/plain; charset="UTF-8"

Hi team,

Thanks for joining yesterday's sprint sync. Here is a quick summary:
- Frontend Checkpoint 1 passed health verification.
- Next design review is scheduled for Thursday at 2:00 PM.
- Documentation links are available on the internal portal: https://portal.example.com/docs

Best regards,
Alex`,
  },
  {
    id: 'suspicious-urgency',
    label: 'Suspicious Urgency & Credential Request',
    raw: `From: security-alerts@example.test
To: employee@example.com
Subject: URGENT: Account Suspension Notice - Immediate Verification Required
Date: Tue, 15 Dec 2026 10:15:00 +0000
MIME-Version: 1.0
Content-Type: text/plain; charset="UTF-8"

ATTENTION USER,

Your corporate mailbox will be permanently suspended within 2 hours due to unusual sign-in activity.

To prevent immediate lockout, verify your username, password, and MFA recovery code at:
https://login-verify.example.test/auth/confirm

Failure to act immediately will result in loss of access.

IT Security Desk`,
  },
  {
    id: 'html-link-mismatch',
    label: 'HTML Link-Mismatch Sample',
    raw: `From: billing@example.com
To: accounts@example.com
Subject: Invoice #INV-4092 Ready for Review
Date: Tue, 15 Dec 2026 11:05:00 +0000
MIME-Version: 1.0
Content-Type: text/html; charset="UTF-8"

<html>
  <body>
    <p>Hello,</p>
    <p>Your monthly statement is ready. Please review it at:</p>
    <p>
      <a href="https://collect.example.test/redirect?id=4092">
        https://billing.example.com/invoices/INV-4092
      </a>
    </p>
    <p>Thank you,<br/>Billing Support</p>
  </body>
</html>`,
  },
];
