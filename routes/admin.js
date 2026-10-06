const express = require('express')
const router = express.Router()
var uuid = require("uuid");
const { MongoClient, ObjectId } = require("mongodb");
const uri = "mongodb+srv://iemdpk:Imback2play@localserver.cwqbg.mongodb.net";
const client = new MongoClient(uri);
const axios  = require('axios');
const moment = require('moment-timezone');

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
        };

        const insertResult = await client.db("Dhode").collection("order").insertOne(orderDoc);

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

router.all('/createAccount', async (req, res) => {
    try {
        const params = { ...req.query, ...req.body };
        let email = params.email;
        let notification = params.notificationToken;
        let name = params.name;
        const created_account = moment().tz("Asia/Kolkata").format('YYYY-MM-DD');

        let find = await client.db("Dhode").collection("account").findOne({ email: email });
        
        if (find) {
            return res.status(200).send({ "acknowledged": true, "insertedId": "account already existe" });
        } else {
            let main2 = await client.db("Dhode").collection("account").insertOne({
                email: email,
                notification: notification,
                name: name,
                created_account: created_account
            });
            return res.status(200).send(main2);
        }
    } catch (err) {
        console.error("Error in createAccount:", err);
        return res.status(500).send({ acknowledged: false, error: err.message });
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
    let email = req.query.email;
    let main2 =  await client.db("Dhode").collection("account").find({email:email}).toArray();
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

router.get('/get_coupon',async (req, res) => {

  let coupon = req.query.coupon;
  let email = req.query.email;

  let couponF =  await client.db("Dhode").collection("coupon").find({name:coupon}).toArray();
  if(couponF.length != 0){
  let totalOrderwithCoupon = await client.db("Dhode").collection("order").find({email:email,couponCode:coupon}).toArray();
  
  let expiry = moment(couponF[0].expiryDate).tz("Asia/Kolkata").format('YYYY-MM-DD');
  let current = moment().tz("Asia/Kolkata").format('YYYY-MM-DD');

  if(moment(current).isAfter(expiry)){
    res.send([])
} else {

    if(totalOrderwithCoupon.length <=  JSON.parse(couponF[0].howmany)){
      res.send(couponF)
    }
    else{
      res.send([])
    }

}
  }
  else{
    res.send([])
  }
  
})


module.exports = router