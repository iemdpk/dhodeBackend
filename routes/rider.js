const express = require('express')
const router = express.Router()
var uuid = require("uuid");
const { MongoClient } = require("mongodb");

const uri = "mongodb+srv://deepakmishra:aW5478901@snatched.uad3ly3.mongodb.net";
const client = new MongoClient(uri);
let main = client.db("Dhode").collection("order");

router.get('/upload_image',(req,res)=>{
    res.send("Hello world")
})


module.exports = router