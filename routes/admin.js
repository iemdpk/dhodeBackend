const express = require('express')
const router = express.Router()
var uuid = require("uuid");
const { MongoClient, ObjectId } = require("mongodb");
const uri = "mongodb+srv://iemdpk:Imback2play@localserver.cwqbg.mongodb.net";
const client = new MongoClient(uri);
const axios  = require('axios');
const moment = require('moment-timezone');
const { sendWelcomeEmail } = require('../mailer');

// Pre-connect to MongoDB for fast responses
client.connect().then(() => {
    console.log("MongoDB connection established");
}).catch(err => {
    console.error("MongoDB initial connection error:", err.message);
});

let main = client.db("Dhode").collection("category");
// let sharepoint_api = "http://192.168.1.9:5000/";


router.get('/',async (req, res) => {
    res.send("This is Admin");
});


router.get('/create_category',async (req, res) => {
    let category = req.query.category;
    let image = req.query.image;
    let time = req.query.time;
    let totalCapacity = req.query.totalCapacity;
    let a = await main.insertOne({category:category,image:image,time:time,totalCapacity:totalCapacity});
    res.send(a);
});


router.get('/show_category',async (req, res) => {
    let a = await main.find().toArray();
    res.send(a);
});


router.get('/create_Product',async (req, res) => {
    let main2 = client.db("Dhode").collection("product");
    let category_id = req.query.category_id;
    let product_name = req.query.product_name;
    let product_img = req.query.product_img;
    let product_price = req.query.product_price;
    let cross_price = req.query.cross_price;
    let a = await main2.insertOne({category_id:category_id,product_name:product_name,product_img:product_img,product_price:product_price,cross_price:cross_price});
    res.send(a);
});


router.get('/show_product',async (req, res) => {
    let main2 =  await client.db("Dhode").collection("product").find({category_id:req.query.category_id}).toArray();
    await main2.map((e)=>{
        e.cart = 0;
    });
    res.send(main2);
});

router.all('/create_order', async (req, res) => {
    try {
        const params = { ...req.query, ...req.body };
        const slot = params.slotTiming || "";
        const slotNo = slot ? slot.replace("Slot ", "") : "";
        const centerNumber = '001';
        let orderId = "";
        const slotDate1 = params.slotDate || "";
        const slotData = params.slotData || "today";

        let month = "";
        let date = "";
        
        const isToday = slotData === "today" || (typeof slotDate1 === 'string' && slotDate1.toLowerCase().includes('today'));
        if (isToday) {
            month = moment().tz("Asia/Kolkata").format('MM');
            date = moment().tz("Asia/Kolkata").format('DD');
        } else {
            month = moment().tz("Asia/Kolkata").add(1, "days").format('MM');
            date = moment().tz("Asia/Kolkata").add(1, "days").format('DD');
        }
        
        if (slotNo != "E-Laundry") {
            orderId = `${date}${month}${slotNo}${centerNumber}${Math.floor(Math.random() * 90000) + 10000}`;
        } else {
            orderId = `${month}${date}${moment().tz("Asia/Kolkata").format('HHmm')}${centerNumber}${Math.floor(Math.random() * 90000) + 10000}`;
        }

        const name = params.name || "";
        const address = params.address || "";
        const phone = params.phone || "";
        const order = params.order || "[]";
        const totalPrice = params.totalPrice || 0;
        const email = params.email || "";
        const bucketId = orderId;
        const tax = params.tax || 0;
        const complete = params.completeAddress || "";
        const subscription = params.subscription || "false";
        const coupon = params.coupon || "none";
        const coinsUsed = parseInt(params.coinsUsed || 0, 10);
        const discountAmount = parseFloat(params.discountAmount || 0);
        const paymentMethod = params.paymentMethod || "COD";
        const paymentOrderId = params.paymentOrderId || "";
        const paymentStatus = params.paymentStatus || (paymentMethod === "CASHFREE" ? "PAID" : "PENDING");

        const orderDoc = {
            bucketId: bucketId,
            name: name,
            address: address,
            phone: phone,
            email: email,
            order: typeof order === 'string' ? order : JSON.stringify(order),
            dateTime: moment().tz("Asia/Kolkata").format("M/D/YYYY, h:mm:ss A"),
            status: slotNo != "E-Laundry" ? "Booked" : "Assigned",
            totalPrice: totalPrice,
            slot: slot,
            slotDate: `${date}/${month}`,
            tax: tax,
            completeAddress: complete,
            subscription: subscription,
            coupon: coupon,
            couponCode: coupon,
            discountAmount: discountAmount,
            coinsUsed: coinsUsed,
            paymentMethod: paymentMethod,
            paymentOrderId: paymentOrderId,
            paymentStatus: paymentStatus
        };

        const insertResult = await client.db("Dhode").collection("order").insertOne(orderDoc);

        // Deduct Dhode Coins if redeemed on this order (1 coin = ₹1)
        if (coinsUsed > 0 && email) {
            try {
                const user = await client.db("Dhode").collection("account").findOne({ email: email });
                const currentCoins = typeof user?.dhodeCoins === 'number' ? user.dhodeCoins : 0;
                const actualCoins = Math.min(coinsUsed, currentCoins);
                if (actualCoins > 0) {
                    await client.db("Dhode").collection("account").updateOne(
                        { email: email },
                        { $set: { dhodeCoins: Math.max(0, currentCoins - actualCoins) } }
                    );
                    await client.db("Dhode").collection("coin_transactions").insertOne({
                        email: email,
                        type: 'USED',
                        coins: actualCoins,
                        reason: `Payment discount for laundry order #${bucketId}`,
                        orderId: bucketId,
                        date: moment().tz("Asia/Kolkata").format("YYYY-MM-DD HH:mm:ss")
                    });
                    console.log(`[Coins] Deducted ${actualCoins} Dhode Coins from ${email} for order #${bucketId}`);
                }
            } catch (coinErr) {
                console.error("Error deducting coins in create_order:", coinErr);
            }
        }

        // Note: Normal laundry orders do NOT award referral coins (only subscription purchases do)

        // Immediate lightning-fast response back to user
        return res.status(200).send({
            ...insertResult,
            acknowledged: insertResult.acknowledged,
            insertedId: insertResult.insertedId,
            bucketId: bucketId,
            status: orderDoc.status
        });

    } catch (routeErr) {
        console.error("Error in create_order route:", routeErr);
        return res.status(500).send({ acknowledged: false, error: routeErr.message });
    }
});



router.get('/showOrders',async (req, res) => {
    let email = req.query.email;
    let main2 =  await client.db("Dhode").collection("order").find({email:email}).toArray();
    res.send(main2);
});

// Helper: StaticKing SMS Gateway Dispatch
async function sendStaticKingSMS({ phone, otp, message, templateId, senderId }) {
    const secret = process.env.STATICKING_SECRET || 'flTlGtxRlZnaF2KujEVH';
    const sender = senderId || process.env.STATICKING_SENDER || 'DHODET';
    const tempid = templateId || process.env.STATICKING_TEMPID || '1777179371045397620';
    const route = process.env.STATICKING_ROUTE || 'TA';
    const text = message || `Your Dhode verification code is ${otp}. Do not share this code with anyone. - DHODE`;

    try {
        const params = {
            secret: secret,
            sender: sender,
            receiver: phone,
            route: route,
            msgtype: '1',
            sms: text,
            ...(tempid ? { tempid: tempid } : {})
        };
        const response = await axios.post('https://sms.staticking.com/smsapi/httpapi', null, { params });
        console.log(`[SMS Gateway] StaticKing response for ${phone}:`, response.data);
        const dataStr = typeof response.data === 'string' ? response.data : JSON.stringify(response.data);
        if (dataStr.toLowerCase().includes('not approved') || dataStr.toLowerCase().includes('error') || dataStr.toLowerCase().includes('fail')) {
            return { success: false, raw: response.data };
        }
        return { success: true, raw: response.data };
    } catch (err) {
        console.error(`[SMS Gateway] Error sending SMS to ${phone}:`, err.message);
        return { success: false, error: err.message };
    }
}

// Cashfree Payment Gateway: Create Order Session
router.all('/create_cashfree_order', async (req, res) => {
    try {
        const params = { ...req.query, ...req.body };
        const orderAmount = parseFloat(params.orderAmount || params.amount || 0);
        const customerName = (params.customerName || params.name || 'Customer').trim();
        const customerPhone = (params.customerPhone || params.phone || '9999999999').toString().replace(/\D/g, '').slice(-10);
        const customerEmail = (params.customerEmail || params.email || `${customerPhone}@dhode.in`).trim();
        const customOrderId = (params.orderId || `DHODE_${Date.now()}_${Math.floor(Math.random() * 900 + 100)}`).trim();

        if (!orderAmount || orderAmount <= 0) {
            return res.status(400).send({ success: false, message: 'Invalid order amount' });
        }

        const appId = process.env.CASHFREE_APP_ID || '14853868b0acd9ffa3b3e99105c6835841';
        const secretKey = process.env.CASHFREE_SECRET_KEY || 'cfsk_ma_prod_dbfc46e8ed51a43e874d26d9486c7f2c_a3f80b55';
        const isProd = secretKey.startsWith('cfsk_ma_prod_') || process.env.CASHFREE_ENV === 'PRODUCTION';
        const cfBaseUrl = isProd ? 'https://api.cashfree.com/pg' : 'https://sandbox.cashfree.com/pg';

        if (!appId || !secretKey) {
            return res.status(500).send({ success: false, message: 'Cashfree API credentials not configured' });
        }

        const response = await axios.post(
            `${cfBaseUrl}/orders`,
            {
                order_id: customOrderId,
                order_amount: orderAmount,
                order_currency: 'INR',
                customer_details: {
                    customer_id: customerPhone || `cust_${Date.now()}`,
                    customer_name: customerName,
                    customer_email: customerEmail,
                    customer_phone: customerPhone
                },
                order_meta: {
                    return_url: `https://dhodebackend.onrender.com/admin/cashfree_return?order_id={order_id}`
                }
            },
            {
                headers: {
                    'x-client-id': appId,
                    'x-client-secret': secretKey,
                    'x-api-version': '2023-08-01',
                    'Content-Type': 'application/json'
                }
            }
        );

        return res.status(200).send({
            success: true,
            order_id: response.data.order_id,
            cf_order_id: response.data.cf_order_id,
            payment_session_id: response.data.payment_session_id,
            order_status: response.data.order_status,
            order_amount: response.data.order_amount,
            environment: isProd ? 'production' : 'sandbox'
        });
    } catch (err) {
        console.error('[Cashfree] Error creating order:', err.response?.data || err.message);
        return res.status(500).send({
            success: false,
            message: err.response?.data?.message || err.message,
            raw: err.response?.data
        });
    }
});

// Cashfree Payment Gateway: Hosted Checkout HTML Page (for In-App WebView)
router.get('/cashfree_checkout', (req, res) => {
    const sessionId = (req.query.session_id || '').toString().replace(/[^a-zA-Z0-9_-]/g, '');
    const envMode = (req.query.env || 'production').toString() === 'sandbox' ? 'sandbox' : 'production';

    if (!sessionId) {
        return res.status(400).send('<h3>Missing payment session ID</h3>');
    }

    res.setHeader('Content-Type', 'text/html');
    return res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Dhode Secure Payment</title>
  <script src="https://sdk.cashfree.com/js/v3/cashfree.js"></script>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; margin: 0; background: #f8fafc; color: #0f172a; }
    .loader { border: 4px solid #e2e8f0; border-top: 4px solid #0284c7; border-radius: 50%; width: 40px; height: 40px; animation: spin 0.9s linear infinite; margin-bottom: 16px; }
    @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
    p { font-size: 15px; font-weight: 600; color: #334155; }
  </style>
</head>
<body>
  <div class="loader"></div>
  <p>Redirecting to Cashfree Secure Checkout...</p>
  <script>
    window.addEventListener('DOMContentLoaded', function() {
      try {
        const cashfree = Cashfree({ mode: "${envMode}" });
        cashfree.checkout({
          paymentSessionId: "${sessionId}",
          redirectTarget: "_self"
        });
      } catch (e) {
        document.body.innerHTML = '<p style="color:#dc2626">Unable to load payment gateway. Please try again.</p>';
      }
    });
  </script>
</body>
</html>`);
});

// Cashfree Payment Gateway: Return URL Landing Page
router.get('/cashfree_return', async (req, res) => {
    const orderId = (req.query.order_id || '').toString().replace(/[^a-zA-Z0-9_-]/g, '');
    if (orderId.startsWith('SUB_')) {
        await finalizeSubscriptionPayment(orderId).catch(err => console.error('[Subscription] return page:', err.message));
    }
    res.setHeader('Content-Type', 'text/html');
    return res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Payment Complete</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; margin: 0; background: #f8fafc; color: #0f172a; }
    p { font-size: 16px; font-weight: 600; color: #0284c7; }
  </style>
</head>
<body>
  <p>Verifying payment for order ${orderId}...</p>
</body>
</html>`);
});

// Cashfree Payment Gateway: Verify Order Status
router.all('/verify_cashfree_order', async (req, res) => {
    try {
        const params = { ...req.query, ...req.body };
        const orderId = (params.orderId || params.order_id || '').trim();

        if (!orderId) {
            return res.status(400).send({ success: false, message: 'orderId is required' });
        }

        const appId = process.env.CASHFREE_APP_ID || '14853868b0acd9ffa3b3e99105c6835841';
        const secretKey = process.env.CASHFREE_SECRET_KEY || 'cfsk_ma_prod_dbfc46e8ed51a43e874d26d9486c7f2c_a3f80b55';
        const isProd = secretKey.startsWith('cfsk_ma_prod_') || process.env.CASHFREE_ENV === 'PRODUCTION';
        const cfBaseUrl = isProd ? 'https://api.cashfree.com/pg' : 'https://sandbox.cashfree.com/pg';

        if (!appId || !secretKey || orderId.startsWith('session_sim_')) {
            return res.status(200).send({
                success: true,
                order_id: orderId,
                order_status: 'PAID',
                mode: 'SIMULATION'
            });
        }

        const response = await axios.get(
            `${cfBaseUrl}/orders/${orderId}`,
            {
                headers: {
                    'x-client-id': appId,
                    'x-client-secret': secretKey,
                    'x-api-version': '2023-08-01'
                }
            }
        );

        const isPaid = response.data.order_status === 'PAID';

        return res.status(200).send({
            success: isPaid,
            order_status: response.data.order_status,
            order_amount: response.data.order_amount,
            order_id: response.data.order_id,
            raw: response.data
        });
    } catch (err) {
        console.error('[Cashfree] Error verifying order:', err.response?.data || err.message);
        return res.status(500).send({
            success: false,
            message: err.response?.data?.message || err.message
        });
    }
});

// Endpoint: Send Phone OTP
router.all('/send_phone_otp', async (req, res) => {
    try {
        const params = { ...req.query, ...req.body };
        let rawPhone = (params.phone || params.mobile || params.number || '').toString().trim();
        const cleanPhone = rawPhone.replace(/\D/g, '').slice(-10);

        if (!cleanPhone || cleanPhone.length !== 10) {
            return res.status(400).send({
                success: false,
                message: 'Please enter a valid 10-digit mobile number'
            });
        }

        // Generate 4-digit OTP matching DLT approved sample (1234)
        const otp = Math.floor(1000 + Math.random() * 9000).toString();
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes expiry

        await client.db("Dhode").collection("phone_otps").updateOne(
            { phone: cleanPhone },
            { 
                $set: { 
                    phone: cleanPhone,
                    otp: otp,
                    createdAt: new Date(),
                    expiresAt: expiresAt
                } 
            },
            { upsert: true }
        );

        console.log(`[Phone Auth] Generated OTP for ${cleanPhone}: ${otp}`);

        const smsRes = await sendStaticKingSMS({ phone: cleanPhone, otp: otp });

        return res.status(200).send({
            success: true,
            message: 'OTP sent successfully',
            phone: cleanPhone,
            smsStatus: smsRes.success ? 'sent' : 'pending_dlt',
            devOtp: !smsRes.success ? otp : undefined
        });
    } catch (err) {
        console.error("Error in /send_phone_otp:", err);
        return res.status(500).send({ success: false, message: err.message });
    }
});

// Endpoint: Verify Phone OTP and Register/Login
router.all('/verify_phone_otp', async (req, res) => {
    try {
        const params = { ...req.query, ...req.body };
        let rawPhone = (params.phone || params.mobile || params.number || '').toString().trim();
        const cleanPhone = rawPhone.replace(/\D/g, '').slice(-10);
        const otp = (params.otp || '').toString().trim();
        const notification = params.notificationToken || '';
        const name = (params.name || '').trim();
        const referralCodeUsed = (params.referralCode || params.ref || '').trim();

        if (!cleanPhone || cleanPhone.length !== 10) {
            return res.status(400).send({ success: false, message: 'Invalid phone number' });
        }

        if (!otp) {
            return res.status(400).send({ success: false, message: 'Please enter OTP' });
        }

        const isMasterOtp = cleanPhone === '9876543210' && (otp === '1234' || otp === '123456');
        const otpRecord = await client.db("Dhode").collection("phone_otps").findOne({ phone: cleanPhone });

        let isMatch = false;
        if (isMasterOtp) {
            isMatch = true;
        } else if (otpRecord && otpRecord.otp === otp) {
            if (new Date() > new Date(otpRecord.expiresAt)) {
                return res.status(400).send({ success: false, message: 'OTP has expired. Please request a new one.' });
            }
            isMatch = true;
        }

        if (!isMatch) {
            return res.status(400).send({ success: false, message: 'Incorrect OTP. Please enter the valid OTP.' });
        }

        await client.db("Dhode").collection("phone_otps").deleteOne({ phone: cleanPhone });

        const phoneEmail = `${cleanPhone}@dhode.in`;
        let user = await client.db("Dhode").collection("account").findOne({
            $or: [
                { phone: cleanPhone },
                { email: phoneEmail }
            ]
        });

        const createdDate = moment().tz("Asia/Kolkata").format('YYYY-MM-DD');

        if (user) {
            const updates = {};
            if (!user.phone) updates.phone = cleanPhone;
            if (notification && user.notification !== notification) updates.notification = notification;
            if (name && (!user.name || user.name.startsWith('User '))) updates.name = name;
            if (!user.referralCode) {
                updates.referralCode = "DHODE" + Math.random().toString(36).substring(2, 6).toUpperCase();
            }
            if (user.dhodeCoins === undefined || user.dhodeCoins === null) {
                updates.dhodeCoins = 0;
            }
            if (!user.referredBy && referralCodeUsed) {
                const referrer = await client.db("Dhode").collection("account").findOne({
                    referralCode: { $regex: new RegExp(`^${referralCodeUsed}$`, 'i') }
                });
                if (referrer && referrer._id.toString() !== user._id.toString()) {
                    updates.referredBy = referrer.referralCode;
                    console.log(`[Referral] Linked existing phone user ${cleanPhone} to referrer ${referrer.email || referrer.phone} (${referrer.referralCode})`);
                }
            }

            if (Object.keys(updates).length > 0) {
                await client.db("Dhode").collection("account").updateOne({ _id: user._id }, { $set: updates });
                user = { ...user, ...updates };
            }

            return res.status(200).send({
                success: true,
                isNewUser: false,
                user: user
            });
        } else {
            let validReferredBy = null;
            if (referralCodeUsed) {
                const referrer = await client.db("Dhode").collection("account").findOne({
                    referralCode: { $regex: new RegExp(`^${referralCodeUsed}$`, 'i') }
                });
                if (referrer) {
                    validReferredBy = referrer.referralCode;
                    console.log(`[Referral] New phone user ${cleanPhone} registered with referral code from ${referrer.email || referrer.phone} (${referrer.referralCode})`);
                }
            }

            const myCode = "DHODE" + Math.random().toString(36).substring(2, 6).toUpperCase();
            const newAccountDoc = {
                phone: cleanPhone,
                email: phoneEmail,
                notification: notification,
                name: name || `User ${cleanPhone.slice(-4)}`,
                created_account: createdDate,
                referralCode: myCode,
                referredBy: validReferredBy,
                dhodeCoins: 0,
                referralRewardIssued: false
            };

            const insertResult = await client.db("Dhode").collection("account").insertOne(newAccountDoc);
            const createdUser = { ...newAccountDoc, _id: insertResult.insertedId };

            return res.status(200).send({
                success: true,
                isNewUser: true,
                user: createdUser
            });
        }
    } catch (err) {
        console.error("Error in /verify_phone_otp:", err);
        return res.status(500).send({ success: false, message: err.message });
    }
});

router.all('/createAccount', async (req, res) => {
    try {
        const params = { ...req.query, ...req.body };
        let email = (params.email || '').trim();
        let notification = params.notificationToken;
        let name = params.name || '';
        let referralCodeUsed = (params.referralCode || params.ref || '').trim();
        const created_account = moment().tz("Asia/Kolkata").format('YYYY-MM-DD');

        let find = await client.db("Dhode").collection("account").findOne({ email: email });
        
        if (find) {
            const updates = {};
            if (!find.referralCode) {
                const myCode = "DHODE" + Math.random().toString(36).substring(2, 6).toUpperCase();
                updates.referralCode = myCode;
            }
            if (find.dhodeCoins === undefined || find.dhodeCoins === null) {
                updates.dhodeCoins = 0;
            }
            // If user did not have a referrer previously and provides one on login
            if (!find.referredBy && referralCodeUsed) {
                const referrer = await client.db("Dhode").collection("account").findOne({
                    referralCode: { $regex: new RegExp(`^${referralCodeUsed}$`, 'i') }
                });
                if (referrer && referrer.email !== email && referrer.referralCode !== (find.referralCode || updates.referralCode)) {
                    updates.referredBy = referrer.referralCode;
                    console.log(`[Referral] Linked existing user ${email} to referrer ${referrer.email} (${referrer.referralCode})`);
                }
            }
            if (Object.keys(updates).length > 0) {
                await client.db("Dhode").collection("account").updateOne({ _id: find._id }, { $set: updates });
            }
            return res.status(200).send({
                acknowledged: true,
                insertedId: "account already existe",
                referralCode: find.referralCode || updates.referralCode,
                referredBy: find.referredBy || updates.referredBy || null
            });
        } else {
            // Validate referrer code if provided
            let validReferredBy = null;
            if (referralCodeUsed) {
                const referrer = await client.db("Dhode").collection("account").findOne({
                    referralCode: { $regex: new RegExp(`^${referralCodeUsed}$`, 'i') }
                });
                if (referrer && referrer.email !== email) {
                    validReferredBy = referrer.referralCode;
                    console.log(`[Referral] New user ${email} registered with referral code from ${referrer.email} (${referrer.referralCode})`);
                }
            }

            // Generate unique referral code for this new user
            const myCode = "DHODE" + Math.random().toString(36).substring(2, 6).toUpperCase();
            const accountDoc = {
                email: email,
                notification: notification,
                name: name,
                created_account: created_account,
                referralCode: myCode,
                referredBy: validReferredBy,
                dhodeCoins: 0,
                referralRewardIssued: false
            };

            let main2 = await client.db("Dhode").collection("account").insertOne(accountDoc);

            // Automatically send dynamic welcome email with backend-configured welcome coupon
            sendWelcomeEmail({
                db: client.db("Dhode"),
                email: email,
                name: name
            }).catch(e => console.error("Error sending welcome email:", e.message));

            return res.status(200).send({
                ...main2,
                referralCode: myCode,
                referredBy: validReferredBy
            });
        }
    } catch (err) {
        console.error("Error in createAccount:", err);
        return res.status(500).send({ acknowledged: false, error: err.message });
    }
});

router.all('/apply_referral_code', async (req, res) => {
    try {
        const params = { ...req.query, ...req.body };
        const email = (params.email || '').trim();
        const code = (params.code || params.referralCode || '').trim();

        if (!email || !code) {
            return res.status(400).send({ success: false, error: 'Email and referral code are required' });
        }

        const user = await client.db("Dhode").collection("account").findOne({ email: email });
        if (!user) {
            return res.status(404).send({ success: false, error: 'User not found' });
        }

        if (user.referredBy) {
            return res.status(400).send({ success: false, error: 'You have already applied a referral code.' });
        }

        if (user.referralCode && user.referralCode.toLowerCase() === code.toLowerCase()) {
            return res.status(400).send({ success: false, error: 'You cannot use your own referral code.' });
        }

        const referrer = await client.db("Dhode").collection("account").findOne({
            referralCode: { $regex: new RegExp(`^${code}$`, 'i') }
        });

        if (!referrer || referrer.email === email) {
            return res.status(404).send({ success: false, error: 'Invalid referral code.' });
        }

        await client.db("Dhode").collection("account").updateOne(
            { _id: user._id },
            { $set: { referredBy: referrer.referralCode } }
        );

        console.log(`[Referral] Referral code ${referrer.referralCode} applied for user ${email}`);

        // If user already has an active subscription, award referral coins to referrer immediately!
        const hasActiveSub = user.subscription &&
            user.subscription !== 'false' &&
            user.subscription !== 'Normal Order' &&
            user.subscription !== 'normal-order' &&
            user.subscription !== 'Not Subscribed';

        if (hasActiveSub && !user.referralRewardIssued) {
            const currentRefCoins = typeof referrer.dhodeCoins === 'number' ? referrer.dhodeCoins : 0;
            await client.db("Dhode").collection("account").updateOne(
                { _id: referrer._id },
                { $set: { dhodeCoins: currentRefCoins + 100 } }
            );

            const rewardTimestamp = moment().tz("Asia/Kolkata").format("YYYY-MM-DD HH:mm:ss");
            await client.db("Dhode").collection("coin_transactions").insertOne({
                email: referrer.email,
                type: 'EARNED',
                coins: 100,
                reason: `Referral reward: ${user.name || user.email} has an active subscription!`,
                referredUser: user.email,
                date: rewardTimestamp
            });

            await client.db("Dhode").collection("account").updateOne(
                { _id: user._id },
                { $set: { referralRewardIssued: true, referralRewardDate: rewardTimestamp } }
            );
            console.log(`[Referral Immediate Reward] 100 Dhode Coins awarded to ${referrer.email} upon code apply because ${user.email} already has subscription ${user.subscription}!`);
        }

        return res.status(200).send({
            success: true,
            message: `Referral code applied! When you buy a subscription, ${referrer.name || 'your friend'} will earn 100 Dhode Coins.`,
            referredBy: referrer.referralCode
        });
    } catch (err) {
        console.error("Error in apply_referral_code:", err);
        return res.status(500).send({ success: false, error: err.message });
    }
});


router.get('/add_location',async (req, res) => {

    let userId = req.query.userId;
    let email = req.query.email;
    let streetAddress = req.query.streetAddress;
    let apartment = req.query.apartment;
    let city = req.query.city;
    let state = req.query.state;
    let zip = req.query.zip;
    let phone = req.query.phone;
    let completeAddressFetched = req.query.completeAddressFetched;
    let Lat = req.query.Lat;
    let long = req.query.long;
    
    let a = await client.db("Dhode").collection("location").insertOne({userId:userId,email:email,phone:phone,streetAddress:streetAddress,apartment:apartment,city:city,state:state,zip:zip,completeAddressFetched:completeAddressFetched,lat:Lat,long:long});
    res.send(a);
});

router.get('/get_location',async (req, res) => {
    let email = req.query.email;
    let main2 =  await client.db("Dhode").collection("location").find({email:email}).toArray();
    res.send(main2); 
})
  
router.get('/getAccount',async (req, res) => {
    let email = (req.query.email || '').trim();
    let main2 = await client.db("Dhode").collection("account").find({
        $or: [
            { email: email },
            { phone: email }
        ]
    }).toArray();
    res.send(main2); 
})
  

router.get('/demoLogin',async (req, res) => {
    let main2 = await client.db("Dhode").collection("demo").find().toArray();
    res.send(main2);
});

router.get('/update_order',async (req, res) => {
    let bucketId = req.query.bucketId;
    let order = req.query.order;
    let totalPrice = req.query.totalPrice;
    let tax = req.query.tax;
    let a = await client.db("Dhode").collection("order").updateOne({bucketId:bucketId},{$set:{order:order,tax:tax,totalPrice:totalPrice}});
    res.send(a);
});

router.get('/get_pincode',async (req, res) => {
    let pincode = req.query.pincode;
    let main2 =  await client.db("Dhode").collection("pincode").find({pincode:pincode}).toArray();
    res.send(main2); 
})

router.get('/get_coupon', async (req, res) => {
    try {
        const coupon = (req.query.coupon || '').trim();
        const email = (req.query.email || '').trim();
        const service = (req.query.service || 'Laundry').trim();

        if (!coupon) return res.status(200).send([]);

        const couponRegex = new RegExp(`^${coupon}$`, 'i');
        const couponF = await client.db("Dhode").collection("coupon").find({
            $or: [{ name: couponRegex }, { code: couponRegex }]
        }).toArray();

        if (!couponF || couponF.length === 0) {
            return res.status(200).send([]);
        }

        const c = couponF[0];

        // Check if coupon is marked inactive
        if (c.isActive === false) {
            return res.status(200).send([]);
        }

        // Check expiry date
        if (c.expiryDate && c.expiryDate !== 'No Expiry') {
            const expiry = moment(c.expiryDate).tz("Asia/Kolkata").format('YYYY-MM-DD');
            const current = moment().tz("Asia/Kolkata").format('YYYY-MM-DD');
            if (moment(current).isAfter(expiry)) {
                return res.status(200).send([]);
            }
        }

        // Check category / service match
        if (c.category && c.category.toLowerCase() !== 'all' && service) {
            if (c.category.toLowerCase() !== service.toLowerCase()) {
                return res.status(200).send([]);
            }
        }

        // Check per-user limit
        const limit = parseInt(c.howmany, 10) || 1;
        if (email) {
            const usedCount = await client.db("Dhode").collection("order").countDocuments({
                email: email,
                $or: [
                    { coupon: c.name },
                    { couponCode: c.name },
                    { coupon: c.code },
                    { couponCode: c.code },
                    { coupon: coupon },
                    { couponCode: coupon }
                ]
            });
            if (usedCount >= limit) {
                return res.status(200).send([]);
            }
        }

        const normalized = {
            _id: c._id,
            name: c.name,
            code: c.code || c.name,
            discount: Number(c.discount) || 0,
            discountType: c.discountType || (c.benefit && c.benefit.toLowerCase().includes('free 2kg') ? 'free_qty' : 'percentage'),
            benefit: c.benefit || c.description || `${c.discount}% discount`,
            description: c.description || c.benefit || `${c.discount}% discount`,
            category: c.category || c.service || 'All',
            minAmount: Number(c.minAmount) || 0,
            freeQty: Number(c.freeQty) || 0,
            freeUnit: c.freeUnit || 'kg',
            product: c.product || c.productName || 'All',
            expiryDate: c.expiryDate || 'No Expiry',
            howmany: limit,
            instructions: c.instructions || 'Apply coupon code at checkout.'
        };

        return res.status(200).send([normalized]);
    } catch (err) {
        console.error("Error in get_coupon:", err);
        return res.status(500).send([]);
    }
});


// ------------------ COUPON SYSTEM (Order Summary Available Coupons) ------------------
router.get('/get_available_coupons', async (req, res) => {
    try {
        const email = (req.query.email || '').trim();
        const service = (req.query.service || 'Laundry').trim();
        const current = moment().tz("Asia/Kolkata").format('YYYY-MM-DD');

        const allCoupons = await client.db("Dhode").collection("coupon").find({ isActive: { $ne: false } }).toArray();
        const available = [];

        for (const c of allCoupons) {
            // Check expiry
            if (c.expiryDate && c.expiryDate !== 'No Expiry') {
                const expiry = moment(c.expiryDate).tz("Asia/Kolkata").format('YYYY-MM-DD');
                if (moment(current).isAfter(expiry)) {
                    continue;
                }
            }

            // Check service match if coupon is service-specific
            if (c.category && c.category.toLowerCase() !== 'all' && service) {
                if (c.category.toLowerCase() !== service.toLowerCase()) {
                    continue;
                }
            }

            // Check per-user usage limits
            if (email && c.howmany) {
                const limit = parseInt(c.howmany, 10) || 1;
                const usedCount = await client.db("Dhode").collection("order").countDocuments({
                    email: email,
                    $or: [
                        { coupon: c.name },
                        { couponCode: c.name },
                        { coupon: c.code },
                        { couponCode: c.code }
                    ]
                });
                if (usedCount >= limit) {
                    continue;
                }
            }

            available.push({
                _id: c._id,
                name: c.name,
                code: c.code || c.name,
                discount: Number(c.discount) || 0,
                discountType: c.discountType || (c.benefit && c.benefit.toLowerCase().includes('free 2kg') ? 'free_qty' : 'percentage'),
                description: c.description || c.benefit || `${c.discount}% discount`,
                benefit: c.benefit || c.description || `${c.discount}% discount`,
                category: c.category || c.service || 'All',
                expiryDate: c.expiryDate || 'No Expiry',
                howmany: parseInt(c.howmany, 10) || 1,
                minAmount: Number(c.minAmount) || 0,
                freeQty: Number(c.freeQty) || 0,
                freeUnit: c.freeUnit || 'kg',
                product: c.product || c.productName || 'All',
                instructions: c.instructions || 'Tap apply to redeem on this order.'
            });
        }

        return res.status(200).send(available);
    } catch (err) {
        console.error("Error in get_available_coupons:", err);
        return res.status(500).send({ error: err.message });
    }
});

// ------------------ SUBSCRIPTION MANAGEMENT & USE SUBSCRIPTION ------------------
router.get('/subscription_plans', async (req, res) => {
    try {
        const service = req.query.service || '';
        const filter = {};
        if (req.query.includeInactive !== 'true') {
            filter.isActive = { $ne: false };
        }
        if (service) {
            filter.service = new RegExp(`^${service}$`, 'i');
        }
        const plans = await client.db("Dhode").collection("subscription_plans").find(filter).sort({ service: 1, price: 1 }).toArray();
        return res.status(200).send(plans);
    } catch (err) {
        console.error("Error in subscription_plans:", err);
        return res.status(500).send({ error: err.message });
    }
});

router.post('/subscription_plans', async (req, res) => {
    try {
        const data = req.body || {};
        const name = (data.plan_name || data.name || '').trim();
        if (!name) return res.status(400).send({ error: 'Plan name is required' });

        const doc = {
            plan_name: name,
            name: name,
            service: data.service || 'Laundry',
            price: Number(data.price) || 0,
            allowanceKg: Number(data.allowanceKg) || 0,
            kgAllowance: Number(data.allowanceKg) || 0,
            allowanceQty: Number(data.allowanceQty) || 0,
            quantityAllowance: Number(data.allowanceQty) || 0,
            visits: Number(data.visits) || 0,
            validityDays: Number(data.validityDays) || 30,
            carryForward: Boolean(data.carryForward),
            discountsBenefits: data.discountsBenefits || '',
            usageLimits: data.usageLimits || '',
            description: data.description || '',
            isActive: data.isActive !== false,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        };

        const result = await client.db("Dhode").collection("subscription_plans").insertOne(doc);
        return res.status(201).send({ success: true, insertedId: result.insertedId });
    } catch (err) {
        console.error("Error creating subscription plan:", err);
        return res.status(500).send({ error: err.message });
    }
});

router.put('/subscription_plans/:id', async (req, res) => {
    try {
        const id = req.params.id;
        const data = req.body || {};
        const name = (data.plan_name || data.name || '').trim();
        if (!name) return res.status(400).send({ error: 'Plan name is required' });

        const doc = {
            plan_name: name,
            name: name,
            service: data.service || 'Laundry',
            price: Number(data.price) || 0,
            allowanceKg: Number(data.allowanceKg) || 0,
            kgAllowance: Number(data.allowanceKg) || 0,
            allowanceQty: Number(data.allowanceQty) || 0,
            quantityAllowance: Number(data.allowanceQty) || 0,
            visits: Number(data.visits) || 0,
            validityDays: Number(data.validityDays) || 30,
            carryForward: Boolean(data.carryForward),
            discountsBenefits: data.discountsBenefits || '',
            usageLimits: data.usageLimits || '',
            description: data.description || '',
            isActive: data.isActive !== false,
            updated_at: new Date().toISOString()
        };

        await client.db("Dhode").collection("subscription_plans").updateOne(
            { _id: new ObjectId(id) },
            { $set: doc }
        );
        return res.status(200).send({ success: true });
    } catch (err) {
        console.error("Error updating subscription plan:", err);
        return res.status(500).send({ error: err.message });
    }
});

router.delete('/subscription_plans/:id', async (req, res) => {
    try {
        const id = req.params.id;
        await client.db("Dhode").collection("subscription_plans").deleteOne({ _id: new ObjectId(id) });
        return res.status(200).send({ success: true });
    } catch (err) {
        console.error("Error deleting subscription plan:", err);
        return res.status(500).send({ error: err.message });
    }
});

router.patch('/subscription_plans/:id/status', async (req, res) => {
    try {
        const id = req.params.id;
        const { isActive } = req.body;
        await client.db("Dhode").collection("subscription_plans").updateOne(
            { _id: new ObjectId(id) },
            { $set: { isActive: Boolean(isActive), updated_at: new Date().toISOString() } }
        );
        return res.status(200).send({ success: true });
    } catch (err) {
        console.error("Error toggling subscription plan status:", err);
        return res.status(500).send({ error: err.message });
    }
});

router.get('/user_subscription_status', async (req, res) => {
    try {
        const email = req.query.email || '';
        const service = req.query.service || 'Laundry'; // Laundry, Premium Care, Dry Clean, Shoe Clean

        if (!email) {
            return res.status(200).send({ hasActiveSubscription: false, canUse: false });
        }

        const user = await client.db("Dhode").collection("account").findOne({ email: email });
        if (!user || !user.subscription || user.subscription === 'false' || user.subscription === 'Normal Order' || user.subscription === 'normal-order') {
            return res.status(200).send({ hasActiveSubscription: false, canUse: false });
        }

        const current = moment().tz("Asia/Kolkata");
        let isExpired = false;
        let expiryDateFormatted = user.endSubs || '';
        if (user.endSubs) {
            const exp = moment(user.endSubs).tz("Asia/Kolkata");
            if (current.isAfter(exp)) {
                isExpired = true;
            }
            expiryDateFormatted = exp.format('DD MMMM YYYY');
        }

        const subType = (user.subscription || '').toLowerCase();
        let matchedService = user.subscriptionService || 'Laundry';
        if (!user.subscriptionService) {
            if (subType.includes('premium')) matchedService = 'Premium Care';
            else if (subType.includes('dry')) matchedService = 'Dry Clean';
            else if (subType.includes('shoe')) matchedService = 'Shoe Clean';
            else matchedService = 'Laundry';
        }

        const serviceMatches = matchedService.toLowerCase() === service.toLowerCase();
        const visits = parseInt(user.totalVisit || 0, 10);
        const foldKg = parseFloat(user.washandfold || 0);
        const ironKg = parseFloat(user.washandiron || 0);
        const totalKg = foldKg + ironKg;

        const canUse = !isExpired && serviceMatches && visits > 0 && totalKg > 0;

        return res.status(200).send({
            hasActiveSubscription: !isExpired && serviceMatches,
            canUse: canUse,
            plan: user.subscription,
            service: matchedService,
            remainingKg: totalKg,
            washandfold: foldKg,
            washandiron: ironKg,
            remainingVisits: visits,
            expiryDate: expiryDateFormatted,
            rawEndSubs: user.endSubs
        });
    } catch (err) {
        console.error("Error in user_subscription_status:", err);
        return res.status(500).send({ hasActiveSubscription: false, canUse: false, error: err.message });
    }
});

// ------------------ REFER & EARN — DHODE COINS ------------------
router.get('/referral_info', async (req, res) => {
    try {
        const email = (req.query.email || '').trim();
        if (!email) return res.status(400).send({ error: 'Email required' });

        let user = await client.db("Dhode").collection("account").findOne({ email: email });
        if (!user) return res.status(404).send({ error: 'User not found' });

        if (!user.referralCode) {
            const code = "DHODE" + Math.random().toString(36).substring(2, 6).toUpperCase();
            await client.db("Dhode").collection("account").updateOne({ _id: user._id }, { $set: { referralCode: code, dhodeCoins: user.dhodeCoins || 0 } });
            user.referralCode = code;
        }

        const referredUsers = await client.db("Dhode").collection("account").find({
            referredBy: { $regex: new RegExp(`^${user.referralCode.trim()}$`, 'i') }
        }).toArray();

        // Auto-reconcile rewards for any referred users who have an active subscription
        for (const u of referredUsers) {
            const hasActiveSub = u.subscription &&
                u.subscription !== 'false' &&
                u.subscription !== 'Normal Order' &&
                u.subscription !== 'normal-order' &&
                u.subscription !== 'Not Subscribed';

            if (hasActiveSub && !u.referralRewardIssued) {
                user.dhodeCoins = (typeof user.dhodeCoins === 'number' ? user.dhodeCoins : 0) + 100;
                await client.db("Dhode").collection("account").updateOne(
                    { _id: user._id },
                    { $set: { dhodeCoins: user.dhodeCoins } }
                );

                const rewardTimestamp = moment().tz("Asia/Kolkata").format("YYYY-MM-DD HH:mm:ss");
                await client.db("Dhode").collection("coin_transactions").insertOne({
                    email: user.email,
                    type: 'EARNED',
                    coins: 100,
                    reason: `Referral reward: ${u.name || u.email} purchased a subscription!`,
                    referredUser: u.email,
                    date: rewardTimestamp
                });

                await client.db("Dhode").collection("account").updateOne(
                    { _id: u._id },
                    { $set: { referralRewardIssued: true, referralRewardDate: rewardTimestamp } }
                );
                u.referralRewardIssued = true;
                console.log(`[Referral Reward Reconciled] 100 Coins credited to ${user.email} for referred subscriber ${u.email}`);
            }
        }

        const txns = await client.db("Dhode").collection("coin_transactions").find({ email: email }).sort({ date: -1 }).toArray();

        let earnedCoins = 0;
        let usedCoins = 0;
        txns.forEach(t => {
            if (t.type === 'EARNED') earnedCoins += (t.coins || 0);
            if (t.type === 'USED') usedCoins += (t.coins || 0);
        });

        const referralHistory = referredUsers.map(u => ({
            name: u.name || 'Friend',
            email: u.email ? u.email.replace(/(.{2})(.*)(?=@)/, (gp1, gp2, gp3) => gp2 + "*".repeat(Math.max(1, gp3.length))) : 'Customer',
            date: u.created_account || moment().format('YYYY-MM-DD'),
            rewarded: !!u.referralRewardIssued,
            status: u.referralRewardIssued
                ? 'Completed (Earned 100 Coins)'
                : 'Registered (Subscription Pending)'
        }));

        const currentCoins = typeof user.dhodeCoins === 'number' ? user.dhodeCoins : 0;

        return res.status(200).send({
            referralCode: user.referralCode,
            referralLink: `https://dhode.in/refer?code=${user.referralCode}`,
            referredBy: user.referredBy || null,
            coinBalance: currentCoins,
            earnedCoins: earnedCoins,
            usedCoins: usedCoins,
            remainingCoins: currentCoins,
            referralHistory: referralHistory,
            transactions: txns
        });
    } catch (err) {
        console.error("Error in referral_info:", err);
        return res.status(500).send({ error: err.message });
    }
});

router.all('/pay_with_coins', async (req, res) => {
    try {
        const params = { ...req.query, ...req.body };
        const email = (params.email || '').trim();
        const coinsToUse = parseInt(params.coins || 0, 10);
        const planPrice = parseInt(params.price || 0, 10);

        if (!email) return res.status(400).send({ success: false, error: 'Email required' });

        const user = await client.db("Dhode").collection("account").findOne({ email: email });
        if (!user) return res.status(404).send({ success: false, error: 'User not found' });

        const availableCoins = typeof user.dhodeCoins === 'number' ? user.dhodeCoins : 0;
        if (coinsToUse > availableCoins) {
            return res.status(400).send({ success: false, error: 'Insufficient Dhode Coins' });
        }

        const coinDiscount = Math.min(coinsToUse, planPrice);
        const finalPrice = Math.max(0, planPrice - coinDiscount);

        return res.status(200).send({
            success: true,
            availableCoins: availableCoins,
            coinsUsed: coinDiscount,
            originalPrice: planPrice,
            finalPayablePrice: finalPrice,
            remainingCoins: availableCoins - coinDiscount
        });
    } catch (err) {
        console.error("Error in pay_with_coins:", err);
        return res.status(500).send({ success: false, error: err.message });
    }
});

// Closed: this granted a plan to anyone who called the URL, without payment.
// Plans are now activated by finalizeSubscriptionPayment (below) or from the admin panel.
router.all('/activate_subscription', (req, res) => {
    return res.status(410).send({ acknowledged: false, error: 'Please update the app and pay online to subscribe.' });
});

// ------------------ SUBSCRIPTION PAYMENTS (CASHFREE) ------------------
// The server decides the amount from the plan stored in the database, and a plan is
// activated only after Cashfree itself reports the order as PAID.
const SUB_PUBLIC_URL = process.env.PUBLIC_URL || 'https://dhodebackend.onrender.com';

const cashfreeConfig = () => {
    const appId = process.env.CASHFREE_APP_ID || '14853868b0acd9ffa3b3e99105c6835841';
    const secretKey = process.env.CASHFREE_SECRET_KEY || 'cfsk_ma_prod_dbfc46e8ed51a43e874d26d9486c7f2c_a3f80b55';
    const isProd = secretKey.startsWith('cfsk_ma_prod_') || process.env.CASHFREE_ENV === 'PRODUCTION';
    return {
        isProd,
        baseUrl: isProd ? 'https://api.cashfree.com/pg' : 'https://sandbox.cashfree.com/pg',
        headers: {
            'x-client-id': appId,
            'x-client-secret': secretKey,
            'x-api-version': '2023-08-01',
            'Content-Type': 'application/json'
        }
    };
};

const subDb = () => client.db("Dhode");
const subNow = () => moment().tz("Asia/Kolkata").format("YYYY-MM-DD HH:mm:ss");

// Writes the purchased plan onto the account (same carry-forward rule as the admin panel).
async function grantSubscription(payment) {
    const accounts = subDb().collection("account");
    const user = await accounts.findOne({ email: payment.email });
    if (!user) throw new Error('User not found');

    const plan = payment.plan;
    const allowance = Number(plan.allowanceKg || plan.allowanceQty || 0);
    const isIron = /iron/i.test(plan.name);
    let fold = isIron ? 0 : allowance;
    let iron = isIron ? allowance : 0;
    let visits = Number(plan.visits || 4);

    const today = moment().tz("Asia/Kolkata");
    const expiry = moment(user.endSubs, "YYYY-MM-DD", true);
    const stillActive = expiry.isValid() && expiry.isAfter(today);
    let start = today;

    if (plan.carryForward && stillActive && (user.subscriptionService || 'Laundry') === plan.service) {
        fold += Math.max(0, parseFloat(user.washandfold) || 0);
        iron += Math.max(0, parseFloat(user.washandiron) || 0);
        visits += Math.max(0, parseInt(user.totalVisit, 10) || 0);
        start = expiry;
    }
    const endSubs = start.clone().add(Number(plan.validityDays || 30), "days").format("YYYY-MM-DD");

    await accounts.updateOne(
        { _id: user._id },
        {
            $set: {
                subscription: plan.name,
                subscriptionService: plan.service,
                washandfold: Number(fold.toFixed(2)),
                washandiron: Number(iron.toFixed(2)),
                totalVisit: visits,
                endSubs
            }
        }
    );
    return { user, endSubs };
}

// Coin deduction and referral reward. Runs after the plan is already granted.
async function settleSubscriptionExtras(payment, user) {
    const accounts = subDb().collection("account");
    const coinLog = subDb().collection("coin_transactions");

    if (payment.coins > 0) {
        const available = typeof user.dhodeCoins === 'number' ? user.dhodeCoins : 0;
        const deducted = Math.min(payment.coins, available);
        await accounts.updateOne({ _id: user._id }, { $inc: { dhodeCoins: -deducted } });
        await coinLog.insertOne({
            email: payment.email,
            type: 'USED',
            coins: deducted,
            reason: `Payment discount for ${payment.plan.name} subscription`,
            date: subNow()
        });
    }

    if (!user.referredBy || user.referralRewardIssued) return false;
    const code = user.referredBy.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const referrer = await accounts.findOne({ referralCode: { $regex: new RegExp(`^${code}$`, 'i') } });
    if (!referrer) return false;

    // claim first so the reward can never be paid twice
    const claim = await accounts.updateOne(
        { _id: user._id, referralRewardIssued: { $ne: true } },
        { $set: { referralRewardIssued: true, referralRewardDate: subNow() } }
    );
    if (!claim.modifiedCount) return false;

    await accounts.updateOne({ _id: referrer._id }, { $inc: { dhodeCoins: 100 } });
    await coinLog.insertOne({
        email: referrer.email,
        type: 'EARNED',
        coins: 100,
        reason: `Referral reward: ${user.name || user.email} purchased a subscription!`,
        referredUser: user.email,
        date: subNow()
    });
    return true;
}

// Safe to call any number of times for the same order (app, return page and webhook all do).
async function finalizeSubscriptionPayment(orderId) {
    const payments = subDb().collection("subscription_payments");
    const payment = await payments.findOne({ orderId });
    if (!payment) return { success: false, status: 'UNKNOWN_ORDER', message: 'Payment order not found' };

    const done = (record) => ({
        success: true,
        status: 'ACTIVATED',
        plan: record.plan.name,
        endSubs: record.endSubs,
        coinsUsed: record.coins,
        referrerRewarded: !!record.referrerRewarded
    });
    if (payment.status === 'ACTIVATED') return done(payment);

    if (payment.payable > 0) {
        const cf = cashfreeConfig();
        const { data } = await axios.get(`${cf.baseUrl}/orders/${encodeURIComponent(orderId)}`, { headers: cf.headers });
        if (data.order_status !== 'PAID' || Number(data.order_amount) < payment.payable) {
            return { success: false, status: data.order_status || 'PENDING', message: 'Payment not completed' };
        }
    }

    // only one caller may activate
    const claim = await payments.updateOne({ orderId, status: 'CREATED' }, { $set: { status: 'ACTIVATING' } });
    if (!claim.modifiedCount) {
        const latest = await payments.findOne({ orderId });
        if (latest.status === 'ACTIVATED') return done(latest);
        return { success: false, status: 'ACTIVATING', message: 'Activation in progress' };
    }

    let granted;
    try {
        granted = await grantSubscription(payment);
    } catch (err) {
        await payments.updateOne({ orderId }, { $set: { status: 'CREATED', lastError: err.message } });
        throw err;
    }

    let referrerRewarded = false;
    try {
        referrerRewarded = await settleSubscriptionExtras(payment, granted.user);
    } catch (err) {
        console.error(`[Subscription ${orderId}] coins/referral failed:`, err.message);
    }

    const update = { status: 'ACTIVATED', endSubs: granted.endSubs, referrerRewarded, activatedAt: subNow() };
    await payments.updateOne({ orderId }, { $set: update });
    return done({ ...payment, ...update });
}

router.post('/create_subscription_payment', async (req, res) => {
    try {
        const email = String(req.body.email || '').trim();
        const planId = String(req.body.planId || '');
        const useCoins = req.body.useCoins === true || req.body.useCoins === 'true';

        if (!email || !ObjectId.isValid(planId)) {
            return res.status(400).send({ success: false, message: 'email and a valid planId are required' });
        }
        const user = await subDb().collection("account").findOne({ email });
        if (!user) return res.status(404).send({ success: false, message: 'Account not found' });

        const plan = await subDb().collection("subscription_plans").findOne({ _id: new ObjectId(planId), isActive: { $ne: false } });
        const price = Number(plan && plan.price);
        if (!plan || !(price > 0)) return res.status(404).send({ success: false, message: 'This plan is not available' });

        const balance = typeof user.dhodeCoins === 'number' ? user.dhodeCoins : 0;
        const coins = useCoins ? Math.max(0, Math.floor(Math.min(balance, price))) : 0;
        const payable = Number((price - coins).toFixed(2));
        const orderId = `SUB_${Date.now()}_${uuid.v4().slice(0, 8)}`;

        const record = {
            orderId,
            email,
            plan: {
                id: planId,
                name: plan.plan_name || plan.name,
                service: plan.service || 'Laundry',
                allowanceKg: plan.allowanceKg || plan.kgAllowance || 0,
                allowanceQty: plan.allowanceQty || plan.quantityAllowance || 0,
                visits: plan.visits || 4,
                validityDays: plan.validityDays || 30,
                carryForward: !!plan.carryForward
            },
            price,
            coins,
            payable,
            status: 'CREATED',
            createdAt: subNow()
        };
        await subDb().collection("subscription_payments").insertOne(record);

        // fully covered by coins: nothing to charge
        if (payable <= 0) {
            return res.status(200).send({ ...(await finalizeSubscriptionPayment(orderId)), order_id: orderId, payable: 0 });
        }

        const phone = String(user.phone || email).replace(/\D/g, '').slice(-10);
        const cf = cashfreeConfig();
        const { data } = await axios.post(
            `${cf.baseUrl}/orders`,
            {
                order_id: orderId,
                order_amount: payable,
                order_currency: 'INR',
                customer_details: {
                    customer_id: String(user._id),
                    customer_name: user.name || 'Customer',
                    customer_email: email.includes('@') ? email : `${phone || 'customer'}@dhode.in`,
                    customer_phone: phone.length === 10 ? phone : '9999999999'
                },
                order_meta: {
                    return_url: `${SUB_PUBLIC_URL}/admin/cashfree_return?order_id={order_id}`,
                    notify_url: `${SUB_PUBLIC_URL}/admin/subscription_payment_webhook`
                },
                order_note: `Subscription: ${record.plan.name}`
            },
            { headers: cf.headers }
        );

        return res.status(200).send({
            success: true,
            status: 'PAYMENT_REQUIRED',
            order_id: orderId,
            payment_session_id: data.payment_session_id,
            payable,
            environment: cf.isProd ? 'production' : 'sandbox'
        });
    } catch (err) {
        console.error('[Subscription] create payment failed:', err.response?.data || err.message);
        return res.status(500).send({ success: false, message: 'Could not start the payment. Please try again.' });
    }
});

router.post('/confirm_subscription_payment', async (req, res) => {
    try {
        const orderId = String(req.body.orderId || '').trim();
        if (!orderId) return res.status(400).send({ success: false, message: 'orderId is required' });
        return res.status(200).send(await finalizeSubscriptionPayment(orderId));
    } catch (err) {
        console.error('[Subscription] confirm failed:', err.response?.data || err.message);
        return res.status(500).send({ success: false, status: 'ERROR', message: 'Could not verify the payment yet.' });
    }
});

// Cashfree server-to-server notice. Nothing in the body is trusted beyond the order id:
// finalize re-checks the status with Cashfree.
router.post('/subscription_payment_webhook', async (req, res) => {
    try {
        const orderId = String(req.body?.data?.order?.order_id || '');
        if (orderId.startsWith('SUB_')) await finalizeSubscriptionPayment(orderId);
        return res.status(200).send({ received: true });
    } catch (err) {
        console.error('[Subscription] webhook failed:', err.response?.data || err.message);
        return res.status(500).send({ received: false });
    }
});

router.get('/test_welcome_email', async (req, res) => {
    try {
        const email = req.query.email || 'info@dhode.in';
        const name = req.query.name || 'Deepak';
        const result = await sendWelcomeEmail({ db: client.db("Dhode"), email, name });
        return res.status(200).send(result);
    } catch (err) {
        return res.status(500).send({ error: err.message });
    }
});

module.exports = router;