# Monthly package and email

## Package price

New checkouts charge one monthly package. The official amount is KSh 5,000 per student per month, whether the student selects one course or all six. Access is still limited to the selected courses. Existing verified one-time access is not rewritten.

Super Admin can change the package amount on the Courses screen. That saves an institution setting. It does not change historical payments.

## M-Pesa recipient

The official contact number and M-Pesa Send Money recipient are the same: +254715238217. The API uses this number when Super Admin has not saved a different confirmed recipient and `MPESA_MANUAL_RECIPIENT` is unset. Registration shows the number and accepts a transaction reference. The payment stays pending until Super Admin verifies it.

Super Admin can save the same number from Settings. The package price stays KSh 5,000.

```bash
MPESA_MANUAL_RECIPIENT=+254715238217
```

Daraja STK stays off until consumer key, consumer secret, passkey, shortcode, and callback URL are all set in production.

## Email

The official contact address is Dasiinstitute@gmail.com. Messages are sent only when SMTP accepts them.

```bash
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
SMTP_FROM=Dasiinstitute@gmail.com
PUBLIC_APP_URL=https://students.example.com
```

Leave these unset until the provider account exists. In-app notifications still work. Password reset in production includes a link only when `PUBLIC_APP_URL` is set and SMTP accepts the message. Do not put the Gmail password in frontend code or Git.
