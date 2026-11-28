import "dotenv/config";
import express from "express"; import cors from "cors"; import mongoose from "mongoose"; import bcrypt from "bcryptjs"; import jwt from "jsonwebtoken"; import crypto from "crypto"; import multer from "multer"; import path from "path"; import fs from "fs";
import {Campaign,CampaignRequest,Donation,Receipt,User} from "./models/models.js"; import {seedCampaigns,seedRequests} from "./seedData.js";
const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/relieftrack";
const JWT_SECRET = process.env.JWT_SECRET;
app.use(cors()); app.use(express.json({limit:"2mb"}));
const uploadDir=path.resolve("uploads"); fs.mkdirSync(uploadDir,{recursive:true});
const storage=multer.diskStorage({destination:(_r,_f,cb)=>cb(null,uploadDir),filename:(_r,file,cb)=>cb(null,`${Date.now()}-${crypto.randomBytes(6).toString("hex")}${path.extname(file.originalname).toLowerCase()}`)});
const uploader=multer({storage,limits:{fileSize:5*1024*1024},fileFilter:(_r,f,cb)=>cb(null,/\.(pdf|png|jpe?g)$/i.test(f.originalname))}); app.use("/uploads",express.static(uploadDir));
const today=()=>new Date().toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"}); const makeId=p=>`${p}-${Date.now()}-${crypto.randomBytes(5).toString("hex")}`;
const publicUser=u=>({id:u._id,name:u.name,email:u.email,phone:u.phone,role:u.role,organization:u.organization});
function auth(req,res,next){const h=req.headers.authorization||"";try{if(!h.startsWith("Bearer "))throw 0;const d=jwt.verify(h.slice(7),JWT_SECRET);req.user=d;next();}catch{return res.status(401).json({message:"Please log in to continue."});}}
const allow=(...roles)=>(req,res,next)=>roles.includes(req.user.role)?next():res.status(403).json({message:"You do not have permission for this action."});
const tokenFor=u=>jwt.sign({id:u._id.toString(),role:u.role,email:u.email},JWT_SECRET,{expiresIn:"12h"});
app.get("/api/health",(_q,s)=>s.json({status:"ok"}));
app.post("/api/auth/register",async(req,res,next)=>{try{const {name,email,password,phone,role="Donor",organization}=req.body;if(!name?.trim()||!/^\S+@\S+\.\S+$/.test(email||"")||String(password||"").length<8||!/^\d{10}$/.test(String(phone||""))||!["Donor","NGO"].includes(role))return res.status(400).json({message:"Enter a name, valid email, 10-digit phone, password (at least 8 characters), and Donor or NGO role."});if(role==="NGO"&&!organization?.trim())return res.status(400).json({message:"Enter your NGO/organization name."});if(await User.findOne({email:email.toLowerCase()}))return res.status(409).json({message:"An account with this email already exists."});const u=await User.create({name:name.trim(),email:email.toLowerCase(),phone,passwordHash:await bcrypt.hash(password,12),role,organization});res.status(201).json({token:tokenFor(u),user:publicUser(u)});}catch(e){next(e);}});
app.post("/api/auth/login",async(req,res,next)=>{try{const u=await User.findOne({email:String(req.body.email||"").toLowerCase()});if(!u||!u.active||!(await bcrypt.compare(String(req.body.password||""),u.passwordHash)))return res.status(401).json({message:"Invalid email or password."});res.json({token:tokenFor(u),user:publicUser(u)});}catch(e){next(e);}});
app.get("/api/auth/me",auth,async(req,res,next)=>{try{const u=await User.findById(req.user.id);if(!u||!u.active)return res.status(401).json({message:"Account is unavailable."});res.json({user:publicUser(u)});}catch(e){next(e);}});
app.get("/api/data",auth,async(req,res,next)=>{try{const [campaigns,requests,donations,receipts]=await Promise.all([Campaign.find().sort({createdAt:1}).lean(),CampaignRequest.find(req.user.role==="Admin"?{}:{applicantId:req.user.id}).sort({createdAt:-1}).lean(),Donation.find(req.user.role==="Admin"?{}:{donorId:req.user.id}).sort({createdAt:-1}).lean(),Receipt.find(req.user.role==="Admin"?{}:{uploaderId:req.user.id}).sort({createdAt:-1}).lean()]);res.json({campaigns,requests,donations,receipts});}catch(e){next(e);}});
// Demo contribution mode: a simulated successful transaction; no real payment is taken.
app.post("/api/donations/demo",auth,allow("Donor"),async(req,res,next)=>{
  let updatedCampaign=null;
  try {
    const {campaignId,name,mobile,amount,reference}=req.body;
    const value=Number(amount);
    if(!Number.isInteger(value)||value<1||value>1000000) return res.status(400).json({message:"Enter a valid donation amount (₹1 to ₹10,00,000)."});
    if(!campaignId||!name?.trim()||!/^[0-9]{10}$/.test(String(mobile||""))) return res.status(400).json({message:"Enter the campaign, your name and a valid 10-digit mobile number."});
    const ref=String(reference||makeId("DEMO")).trim();
    const campaign=await Campaign.findOne({id:String(campaignId),status:"Active"});
    if(!campaign) return res.status(404).json({message:"Active campaign not found. Refresh the page and choose the campaign again."});
    if(await Donation.findOne({campaignId:String(campaignId),reference:ref})) return res.status(409).json({message:"This reference is already used for this campaign. Leave the optional reference blank and try again."});
    // Increment the campaign total first; if recording the donation fails, roll it back.
    updatedCampaign=await Campaign.findOneAndUpdate({id:String(campaignId),status:"Active"},{$inc:{raised:value}},{new:true,runValidators:true});
    if(!updatedCampaign) return res.status(404).json({message:"Campaign could not be updated. Please refresh and try again."});
    const donation=await Donation.create({id:makeId("DON"),campaignId:String(campaignId),campaign:campaign.title,name:name.trim(),mobile:String(mobile),donorId:req.user.id,amount:value,reference:ref,date:new Date().toLocaleString("en-IN"),status:"SUCCESS (DEMO)"});
    return res.status(201).json({donation,campaign:updatedCampaign,message:"Demo payment successful. Donation saved and campaign total updated. No real money was transferred."});
  } catch(e) {
    console.error("Demo donation failed:",e);
    if(e?.code===11000) return res.status(409).json({message:"This transaction reference was already used. Leave the optional reference field blank and try again."});
    if(updatedCampaign) {
      try { await Campaign.updateOne({id:String(req.body.campaignId)},{$inc:{raised:-Number(req.body.amount)}}); }
      catch(rollbackError) { console.error("Donation rollback failed:",rollbackError); }
    }
    next(e);
  }
});
app.post("/api/requests",auth,allow("NGO"),uploader.single("document"),async(req,res,next)=>{try{const {title,location,category,goal,reason}=req.body;if(!title?.trim()||!location?.trim()||!reason?.trim()||Number(goal)<=0)return res.status(400).json({message:"Complete all campaign request fields."});const item=await CampaignRequest.create({id:makeId("REQ"),applicant:req.user.name,email:req.user.email,phone:"",title,location,category,goal:Number(goal),reason,document:req.file?`/uploads/${req.file.filename}`:"",applicantId:req.user.id,status:"Pending",date:today()});res.status(201).json(item);}catch(e){next(e);}});
app.patch("/api/requests/:id",auth,allow("Admin"),async(req,res,next)=>{try{const {status}=req.body;if(!["Approved","Rejected"].includes(status))return res.status(400).json({message:"Invalid decision."});const r=await CampaignRequest.findOne({id:req.params.id});if(!r)return res.status(404).json({message:"Request not found."});if(r.status!=="Pending")return res.status(409).json({message:"Request already reviewed."});r.status=status;await r.save();let campaign=null;if(status==="Approved")campaign=await Campaign.create({id:makeId("CMP"),title:r.title,location:r.location,category:r.category,organizer:r.applicant,organizerId:r.applicantId,verified:true,status:"Active",goal:r.goal,raised:0,spent:0,families:0,description:r.reason,updates:[],expenses:[]});res.json({request:r,campaign});}catch(e){next(e);}});
app.post("/api/receipts",auth,allow("NGO"),uploader.single("file"),async(req,res,next)=>{try{const {campaignId,expense,amount}=req.body;const c=await Campaign.findOne({id:campaignId,organizerId:req.user.id});if(!c)return res.status(404).json({message:"Campaign not found in your NGO account."});if(!expense?.trim()||Number(amount)<=0)return res.status(400).json({message:"Enter expense details and amount."});if(!req.file)return res.status(400).json({message:"Please attach a PDF or image receipt (max 5 MB)."});const r=await Receipt.create({id:makeId("REC"),campaignId,expense,amount:Number(amount),file:`/uploads/${req.file.filename}`,fileName:req.file.originalname,uploaderId:req.user.id,status:"Pending review",date:today()});res.status(201).json(r);}catch(e){next(e);}});
app.patch("/api/receipts/:id",auth,allow("Admin"),async(req,res,next)=>{try{const r=await Receipt.findOne({id:req.params.id});if(!r)return res.status(404).json({message:"Receipt not found."});if(r.status!=="Pending review")return res.status(409).json({message:"Receipt already reviewed."});if(!["Verified","Rejected"].includes(req.body.status))return res.status(400).json({message:"Invalid status."});r.status=req.body.status;await r.save();let c=null;if(r.status==="Verified"){c=await Campaign.findOne({id:r.campaignId});if(c){c.spent+=r.amount;c.expenses.push({label:r.expense,amount:r.amount,status:"Verified",receipt:r.file});await c.save();}}res.json({receipt:r,campaign:c});}catch(e){next(e);}});
app.post("/api/campaigns/:id/impact",auth,allow("NGO"),async(req,res,next)=>{try{const c=await Campaign.findOne({id:req.params.id,organizerId:req.user.id});if(!c)return res.status(404).json({message:"Campaign not found in your NGO account."});if(!req.body.message?.trim())return res.status(400).json({message:"Enter an update."});c.families+=Math.max(0,Number(req.body.families)||0);c.updates.unshift(req.body.message.trim());await c.save();res.json(c);}catch(e){next(e);}});
app.use((e,_q,s,_n)=>{console.error(e);if(e instanceof multer.MulterError)return s.status(400).json({message:e.code==="LIMIT_FILE_SIZE"?"File must be 5 MB or smaller.":e.message});s.status(500).json({message:process.env.NODE_ENV === "production" ? "Server error. Please try again." : (e.message || "Server error. Check backend terminal.")});});
async function startServer() {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;
  const adminName = process.env.ADMIN_NAME?.trim() || "ReliefTrack Admin";

  if (!JWT_SECRET || JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET is missing or too short. Set a random secret of at least 32 characters in backend/.env.");
  }
  if (!adminEmail || !/^\S+@\S+\.\S+$/.test(adminEmail)) {
    throw new Error("Set a valid ADMIN_EMAIL in backend/.env.");
  }
  if (!adminPassword || adminPassword.length < 12 || adminPassword === "CHANGE_ME_USE_A_UNIQUE_PASSWORD") {
    throw new Error("Set a unique ADMIN_PASSWORD of at least 12 characters in backend/.env.");
  }

  await mongoose.connect(MONGO_URI);
  console.log("Connected to MongoDB.");

  if (!await Campaign.countDocuments()) await Campaign.insertMany(seedCampaigns);
  if (!await CampaignRequest.countDocuments()) await CampaignRequest.insertMany(seedRequests);

  const existingAdmin = await User.findOne({ email: adminEmail });
  if (!existingAdmin) {
    await User.create({
      name: adminName,
      email: adminEmail,
      passwordHash: await bcrypt.hash(adminPassword, 12),
      role: "Admin",
      phone: "0000000000"
    });
    console.log("Admin account created.");
  } else {
    console.log("Existing Admin account found; its password was not changed.");
  }

  app.listen(PORT, () => console.log(`ReliefTrack backend running at http://localhost:${PORT}`));
}

startServer().catch(error => {
  console.error("Backend startup failed:", error.message);
  process.exit(1);
});
