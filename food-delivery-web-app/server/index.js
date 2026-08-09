import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";

const app=express(), PORT=process.env.PORT||5000;
app.use(cors()); app.use(express.json());

const restaurantSchema=new mongoose.Schema({
 name:String,cuisine:String,rating:{type:Number,default:4.5},deliveryTime:String,
 image:String,location:{lat:Number,lng:Number},menu:[{name:String,description:String,price:Number,category:String,image:String}]
});
const orderSchema=new mongoose.Schema({
 userId:mongoose.Schema.Types.ObjectId,items:Array,total:Number,address:String,
 status:{type:String,default:"Preparing"},createdAt:{type:Date,default:Date.now}
});
const reviewSchema=new mongoose.Schema({restaurantId:mongoose.Schema.Types.ObjectId,userName:String,rating:Number,comment:String,createdAt:{type:Date,default:Date.now}});
const userSchema=new mongoose.Schema({name:String,email:{type:String,unique:true},password:String});
const Restaurant=mongoose.model("Restaurant",restaurantSchema);
const Order=mongoose.model("Order",orderSchema);
const Review=mongoose.model("Review",reviewSchema);
const User=mongoose.model("User",userSchema);

const demoRestaurants=[
{name:"Spice Garden",cuisine:"Indian • Biryani",rating:4.8,deliveryTime:"25–35 min",image:"🍛",location:{lat:17.385,lng:78.4867},menu:[
{name:"Chicken Biryani",description:"Aromatic basmati rice with tender chicken.",price:249,category:"Biryani"},
{name:"Paneer Butter Masala",description:"Creamy tomato gravy with paneer.",price:199,category:"Main"},
{name:"Garlic Naan",description:"Fresh naan with garlic and butter.",price:69,category:"Breads"}]},
{name:"Burger Hub",cuisine:"Burgers • Fast Food",rating:4.6,deliveryTime:"20–30 min",image:"🍔",location:{lat:17.39,lng:78.48},menu:[
{name:"Classic Chicken Burger",description:"Crispy chicken, lettuce and signature sauce.",price:179,category:"Burgers"},
{name:"Cheese Fries",description:"Crispy fries with melted cheese.",price:129,category:"Sides"},
{name:"Chocolate Shake",description:"Cold creamy chocolate shake.",price:119,category:"Drinks"}]},
{name:"Green Bowl",cuisine:"Healthy • Salads",rating:4.5,deliveryTime:"15–25 min",image:"🥗",location:{lat:17.38,lng:78.49},menu:[
{name:"Paneer Power Bowl",description:"Paneer, vegetables, rice and fresh dressing.",price:219,category:"Bowls"},
{name:"Veggie Salad",description:"Fresh seasonal vegetables.",price:149,category:"Salads"},
{name:"Fruit Bowl",description:"Seasonal fresh fruits.",price:129,category:"Desserts"}]}
];

function token(user){return jwt.sign({id:user._id,name:user.name,email:user.email},process.env.JWT_SECRET||"demo-secret",{expiresIn:"2h"});}
function auth(req,res,next){try{const h=req.headers.authorization||"";req.user=jwt.verify(h.replace("Bearer ",""),process.env.JWT_SECRET||"demo-secret");next()}catch{res.status(401).json({message:"Please login first."})}}

app.get("/api/restaurants",async(req,res)=>res.json(await Restaurant.find().select("-__v")));
app.get("/api/restaurants/:id",async(req,res)=>{const r=await Restaurant.findById(req.params.id); if(!r)return res.status(404).json({message:"Restaurant not found"});res.json(r)});
app.post("/api/auth/register",async(req,res)=>{try{const u=await User.create(req.body);res.status(201).json({token:token(u),user:{name:u.name,email:u.email}})}catch(e){res.status(400).json({message:"Email already registered or invalid data."})}});
app.post("/api/auth/login",async(req,res)=>{const u=await User.findOne({email:req.body.email,password:req.body.password});if(!u)return res.status(401).json({message:"Invalid email or password"});res.json({token:token(u),user:{name:u.name,email:u.email}})});
app.get("/api/reviews/:restaurantId",async(req,res)=>res.json(await Review.find({restaurantId:req.params.restaurantId}).sort({createdAt:-1})));
app.post("/api/reviews/:restaurantId",auth,async(req,res)=>{const r=await Review.create({restaurantId:req.params.restaurantId,userName:req.user.name,rating:req.body.rating,comment:req.body.comment});res.status(201).json(r)});
app.post("/api/orders",auth,async(req,res)=>{const o=await Order.create({...req.body,userId:req.user.id});res.status(201).json(o)});
app.get("/api/orders",auth,async(req,res)=>res.json(await Order.find({userId:req.user.id}).sort({createdAt:-1})));
app.get("/api/orders/:id",auth,async(req,res)=>{const o=await Order.findOne({_id:req.params.id,userId:req.user.id});if(!o)return res.status(404).json({message:"Order not found"});res.json(o)});
app.get("/api/health",(req,res)=>res.json({status:"ok"}));

async function start(){
 try{
  await mongoose.connect(process.env.MONGO_URI||"mongodb://127.0.0.1:27017/fooddelivery");
  if(await Restaurant.countDocuments()===0) await Restaurant.insertMany(demoRestaurants);
  app.listen(PORT,()=>console.log(`API running on http://localhost:${PORT}`));
 }catch(e){console.error("MongoDB connection failed:",e.message);process.exit(1)}
}
start();
