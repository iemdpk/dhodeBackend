const express = require('express')
const router = express.Router()
var uuid = require("uuid");
const { MongoClient } = require("mongodb");

const uri = "mongodb+srv://iemdpk:Imback2play@localserver.cwqbg.mongodb.net";
const client = new MongoClient(uri);

let main = client.db("Dhode").collection("category");

router.get('/',async (req, res) => {
    res.send("This is Admin");
});


router.get('/create_category',async (req, res) => {
    let category = req.query.category;
    let image = req.query.image;
    let a = await main.insertOne({category:category,image:image});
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
    let main2 = client.db("Dhode").collection("product");
    let a = await main2.find().toArray();
    res.send(a);
});
  

module.exports = router