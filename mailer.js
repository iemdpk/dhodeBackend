const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: 'smtp.zoho.in',
  port: 465,
  secure: true,
  auth: {
    user: 'info@dhode.in',
    pass: 'ChetanSingh@3232#'
  },
  tls: {
    rejectUnauthorized: false
  }
});

/**
 * Generate responsive HTML for Dhode welcome email
 */
function generateWelcomeEmailHtml({ customerName, couponCode, couponBenefit, couponInstructions, couponValidity }) {
  const name = customerName || 'Valued Customer';
  const code = couponCode || 'NEW2KG';
  const benefit = couponBenefit || 'Free 2kg wash and fold in laundry service.';
  const instructions = couponInstructions || 'Apply this coupon code at checkout when placing your first laundry order.';
  const validity = couponValidity || 'Valid for your first order';

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Welcome to Dhode</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      background-color: #F0F9FF;
      color: #0F172A;
    }
    .wrapper {
      width: 100%;
      table-layout: fixed;
      background-color: #F0F9FF;
      padding: 30px 10px;
    }
    .main-table {
      max-width: 600px;
      margin: 0 auto;
      background-color: #FFFFFF;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 4px 16px rgba(14, 165, 233, 0.08);
      border: 1px solid rgba(14, 165, 233, 0.15);
    }
    .header {
      background: linear-gradient(135deg, #0284C7 0%, #0369A1 100%);
      padding: 36px 30px;
      text-align: center;
    }
    .header-logo {
      display: inline-block;
      background: #FFFFFF;
      color: #FF6600;
      font-size: 28px;
      font-weight: 800;
      padding: 10px 24px;
      border-radius: 30px;
      letter-spacing: 1px;
      box-shadow: 0 4px 10px rgba(0,0,0,0.1);
    }
    .header-tagline {
      color: #E0F2FE;
      font-size: 14px;
      margin-top: 12px;
      letter-spacing: 0.5px;
    }
    .content {
      padding: 32px 30px;
    }
    .greeting {
      font-size: 20px;
      font-weight: 700;
      color: #0F172A;
      margin-bottom: 12px;
    }
    .intro-text {
      font-size: 14px;
      line-height: 1.6;
      color: #475569;
      margin-bottom: 24px;
    }
    .coupon-box {
      background: #F8FAFC;
      border: 2px dashed #0284C7;
      border-radius: 14px;
      padding: 24px;
      text-align: center;
      margin: 24px 0;
    }
    .coupon-label {
      font-size: 12px;
      font-weight: 700;
      color: #0284C7;
      text-transform: uppercase;
      letter-spacing: 1px;
      margin-bottom: 8px;
    }
    .coupon-code {
      display: inline-block;
      background: #0284C7;
      color: #FFFFFF;
      font-size: 24px;
      font-weight: 800;
      padding: 10px 28px;
      border-radius: 8px;
      letter-spacing: 2px;
      margin: 8px 0;
    }
    .coupon-benefit {
      font-size: 16px;
      font-weight: 600;
      color: #0F172A;
      margin: 10px 0 6px 0;
    }
    .coupon-instructions {
      font-size: 13px;
      color: #64748B;
      line-height: 1.5;
    }
    .coupon-validity {
      font-size: 12px;
      color: #0369A1;
      font-weight: 600;
      margin-top: 8px;
    }
    .services-grid {
      background: #F0F9FF;
      border-radius: 12px;
      padding: 16px;
      margin: 24px 0;
    }
    .services-title {
      font-size: 13px;
      font-weight: 700;
      color: #0369A1;
      text-transform: uppercase;
      margin-bottom: 8px;
      text-align: center;
    }
    .services-list {
      display: flex;
      justify-content: space-around;
      text-align: center;
      font-size: 12px;
      color: #334155;
      font-weight: 600;
    }
    .cta-button {
      display: block;
      width: 220px;
      margin: 26px auto 10px auto;
      background: #FF6600;
      color: #FFFFFF !important;
      text-align: center;
      padding: 14px 20px;
      border-radius: 10px;
      font-weight: 700;
      text-decoration: none;
      font-size: 15px;
      box-shadow: 0 4px 12px rgba(255, 102, 0, 0.3);
    }
    .footer {
      background-color: #F8FAFC;
      border-top: 1px solid #E2E8F0;
      padding: 24px 30px;
      text-align: center;
      font-size: 12px;
      color: #64748B;
      line-height: 1.6;
    }
    .footer a {
      color: #0284C7;
      text-decoration: none;
    }
  </style>
</head>
<body>
  <div class="wrapper">
    <table class="main-table" width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td class="header">
          <div class="header-logo">Dhode</div>
          <div class="header-tagline">Doorstep Laundry • Dry Clean • Premium Care • Shoe Care</div>
        </td>
      </tr>
      <tr>
        <td class="content">
          <div class="greeting">Welcome to Dhode, ${name}! 🎉</div>
          <div class="intro-text">
            We are excited to welcome you to the Dhode family! Dhode is your premium doorstep care partner — offering state-of-the-art washing, steam ironing, specialized dry cleaning, and sneaker/shoe restoration delivered right to your doorstep.
          </div>

          <!-- Welcome Coupon Gift Box -->
          <div class="coupon-box">
            <div class="coupon-label">✨ Exclusive Welcome Gift ✨</div>
            <div class="coupon-code">${code}</div>
            <div class="coupon-benefit">${benefit}</div>
            <div class="coupon-instructions">${instructions}</div>
            <div class="coupon-validity">${validity}</div>
          </div>

          <!-- Services Overview -->
          <div class="services-grid">
            <div class="services-title">Services Available on Dhode</div>
            <table width="100%" cellpadding="4" cellspacing="0" style="text-align: center; font-size: 13px; color: #1E293B;">
              <tr>
                <td>🧺 <strong>Laundry</strong></td>
                <td>✨ <strong>Premium Care</strong></td>
                <td>👔 <strong>Dry Clean</strong></td>
                <td>👟 <strong>Shoe Clean</strong></td>
              </tr>
            </table>
          </div>

          <a href="https://dhode.in" class="cta-button">Open Dhode & Order</a>
        </td>
      </tr>
      <tr>
        <td class="footer">
          Need assistance? Our support team is here to help!<br>
          📞 Call / WhatsApp: <a href="tel:9355555484"><strong>9355555484</strong></a> | 📧 Email: <a href="mailto:info@dhode.in">info@dhode.in</a><br>
          <span style="color: #94A3B8; font-size: 11px; margin-top: 8px; display: inline-block;">© ${new Date().getFullYear()} Dhode Technology. All rights reserved.</span>
        </td>
      </tr>
    </table>
  </div>
</body>
</html>
  `;
}

/**
 * Send welcome email to customer with backend-configured welcome coupon
 */
async function sendWelcomeEmail({ db, email, name }) {
  if (!email || typeof email !== 'string' || !email.includes('@')) {
    console.log('[Mailer] Skipping welcome email: invalid email', email);
    return { success: false, reason: 'Invalid email' };
  }

  try {
    // Backend is the source of truth for welcome coupon:
    let coupon = null;
    if (db) {
      coupon = await db.collection('coupon').findOne({ isWelcome: true });
      if (!coupon) {
        coupon = await db.collection('coupon').findOne({ name: 'NEW2KG' });
      }
      if (!coupon) {
        coupon = await db.collection('coupon').findOne({ name: 'WELCOME10' });
      }
    }

    const couponCode = coupon ? coupon.name : 'NEW2KG';
    const couponBenefit = coupon ? (coupon.benefit || coupon.description || `${coupon.discount} discount`) : 'Free 2kg wash and fold in laundry service.';
    const couponInstructions = coupon ? (coupon.instructions || 'Apply coupon code at checkout on your laundry order.') : 'Apply code NEW2KG at checkout on your laundry order.';
    const couponValidity = coupon && coupon.expiryDate ? `Valid until ${coupon.expiryDate}` : 'Special welcome validity';

    const html = generateWelcomeEmailHtml({
      customerName: name || 'Customer',
      couponCode,
      couponBenefit,
      couponInstructions,
      couponValidity
    });

    const mailOptions = {
      from: '"Dhode" <info@dhode.in>',
      to: email,
      subject: `Welcome to Dhode! Here is your gift: ${couponCode} (${couponBenefit}) 🎁`,
      html: html
    };

    console.log(`[Mailer] Sending welcome email to ${email} with coupon ${couponCode}...`);
    const info = await transporter.sendMail(mailOptions);
    console.log(`[Mailer] Welcome email sent successfully to ${email}. MessageId: ${info.messageId}`);
    return { success: true, messageId: info.messageId, couponCode };
  } catch (error) {
    console.error(`[Mailer] Failed to send welcome email to ${email}:`, error.message);
    return { success: false, error: error.message };
  }
}

module.exports = {
  transporter,
  sendWelcomeEmail,
  generateWelcomeEmailHtml
};
