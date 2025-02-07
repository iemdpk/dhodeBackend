const express = require('express')
const router = express.Router()
var uuid = require("uuid");
const { MongoClient } = require("mongodb");
const { ObjectId } = require("mongodb");
const uri = "mongodb+srv://iemdpk:Imback2play@localserver.cwqbg.mongodb.net";
const client = new MongoClient(uri);
const axios  = require('axios');
const { execFile } = require('child_process');

let main = client.db("Dhode").collection("category");
let sharepoint_api = "http://192.168.1.9:5000/";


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

router.get('/create_order',async (req, res) => {

    let name = req.query.name;
    let address = req.query.address;
    let phone = req.query.phone;
    let order = req.query.order;
    let totalPrice = req.query.totalPrice;
    let email = req.query.email;
    let bucketId = Math.random().toString(36).substr(2, 9)
    let slot = req.query.slotTiming;
  
    
    let a = await client.db("Dhode").collection("order").insertOne({
        bucketId:bucketId,
        name:name,
        address:address,
        phone:phone,
        email:email,
        order:order,
        dateTime:new Date().toLocaleString(),
        status:"pending",
        totalPrice:totalPrice,
        slot:slot,
    });

    try {
        const { stdout, stderr } = await new Promise((resolve, reject) => {
            execFile('python3', ['./order.py',bucketId,name,address,phone,email,str(order),'Pending',totalPrice], (error, stdout, stderr) => {
            if (error) {
                reject(error);
            } else {
                resolve({ stdout, stderr });
            }
            });
        });

    if (stdout) {
        console.log(stdout);
    }
    if (stderr) {
        console.log("This is Error ", stderr);
    }
    } catch (error) {
        console.log(error);
    }

        
    res.send(a);

});



router.get('/showOrders',async (req, res) => {
    let email = req.query.email;
    let main2 =  await client.db("Dhode").collection("order").find({email:email, status:"pending"}).toArray();
    res.send(main2);
});

router.get('/createAccount',async (req, res) => {
    let email = req.query.email;
    let notification = req.query.notificationToken;
    let name = req.query.name;

    let find =  await client.db("Dhode").collection("account").findOne({email:email});
    if(find){
        res.status(200).send({"acknowledged":true,"insertedId":"account already existe"});
    } else {
        let main2 =  await client.db("Dhode").collection("account").insertOne({email:email,notification:notification,name:name});
        res.status(200).send(main2);
    }
    
});


router.get('/complete_profile',async (req, res) => {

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
    
    let a = await client.db("Dhode").collection("account").updateOne({email:email},{$set:{phone:phone,streetAddress:streetAddress,apartment:apartment,city:city,state:state,zip:zip,completeAddressFetched:completeAddressFetched,lat:Lat,long:long}});
    res.send(a);
});

router.get('/getAccount',async (req, res) => {
    let email = req.query.email;
    let main2 =  await client.db("Dhode").collection("account").find({email:email}).toArray();
    res.send(main2); 
})
  

router.get('/demoLogin',async (req, res) => {
    let main2 = await client.db("Dhode").collection("demo").find().toArray();
    res.send(main2);
});


module.exports = router