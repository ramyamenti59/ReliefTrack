import { useEffect, useMemo, useState } from "react";
import { api } from "./api.js";
import {
  Activity, AlertTriangle, ArrowDownRight, ArrowUpRight, BadgeCheck,
  BarChart3, Bell, Check, CheckCircle2, ChevronDown, CircleDollarSign,
  ClipboardCheck, Clock3, FileCheck2, FileText, HandHeart, HeartHandshake,
  Home, LifeBuoy, LogOut, MapPin, Menu, Plus, Search, ShieldCheck,
  SlidersHorizontal, TrendingUp, UploadCloud, Users, Wallet, X, XCircle
} from "lucide-react";

const seedCampaigns = [
  {
    id: "CMP-1001", title: "Andhra Pradesh Flood Relief", location: "Vijayawada, Andhra Pradesh",
    category: "Flood", organizer: "Helping Hands Foundation", verified: true, status: "Active",
    goal: 1200000, raised: 845000, spent: 510000, families: 840,
    description: "Food kits, safe drinking water, medicines and temporary shelter for families affected by flooding.",
    updates: ["1,200 food kits distributed", "Medical camp supported 340 people", "Temporary shelter arranged for 85 families"],
    expenses: [{ label: "Food and water kits", amount: 220000, status: "Verified", receipt: "food-kits-receipt.pdf" }, { label: "Medical supplies", amount: 175000, status: "Verified", receipt: "medical-supplies.pdf" }, { label: "Temporary shelter", amount: 115000, status: "Pending review", receipt: "shelter-bills.pdf" }]
  },
  {
    id: "CMP-1002", title: "Emergency Food & Shelter", location: "Guntur, Andhra Pradesh",
    category: "Emergency", organizer: "Community Care Network", verified: true, status: "Active",
    goal: 750000, raised: 486000, spent: 292000, families: 460,
    description: "Essential groceries, blankets and temporary accommodation for displaced families.",
    updates: ["460 family food packs delivered", "Two temporary relief centres supplied"],
    expenses: [{ label: "Food supplies", amount: 190000, status: "Verified", receipt: "food-invoice.pdf" }, { label: "Blankets", amount: 102000, status: "Verified", receipt: "blankets.pdf" }]
  },
  {
    id: "CMP-1003", title: "Medical Aid for Families", location: "Eluru, Andhra Pradesh",
    category: "Medical", organizer: "Health First NGO", verified: true, status: "Active",
    goal: 500000, raised: 318000, spent: 146000, families: 320,
    description: "First aid, essential medicines and mobile medical support for affected communities.",
    updates: ["Mobile medical team visited 4 villages", "320 families received basic medical kits"],
    expenses: [{ label: "Medicine and first aid", amount: 146000, status: "Verified", receipt: "medical-bill.pdf" }]
  },
  {
    id: "CMP-1004", title: "Cyclone Recovery Support", location: "Machilipatnam, Andhra Pradesh",
    category: "Cyclone", organizer: "Coastal Relief Group", verified: true, status: "Active",
    goal: 900000, raised: 275000, spent: 85000, families: 190,
    description: "Emergency kits and recovery materials for coastal households after severe weather.",
    updates: ["Emergency kits delivered to 190 households"],
    expenses: [{ label: "Emergency kits", amount: 85000, status: "Verified", receipt: "kit-receipt.pdf" }]
  }
];

const seedRequests = [
  { id: "REQ-2041", applicant: "Sita Community Volunteers", email: "sita@example.org", phone: "9876543210", title: "Village Clean Water Campaign", location: "NTR District, Andhra Pradesh", category: "Water", goal: 350000, reason: "Restore access to safe drinking water by supplying water cans and temporary filtration units.", document: "organization-registration.pdf", status: "Pending", date: "17 Nov 2026" },
  { id: "REQ-2042", applicant: "Green Hope Society", email: "greenhope@example.org", phone: "9123456780", title: "Post-Storm Roof Repair", location: "Krishna District, Andhra Pradesh", category: "Housing", goal: 600000, reason: "Provide tarpaulins and basic roof repair materials to vulnerable households.", document: "trust-certificate.pdf", status: "Pending", date: "16 Nov 2026" }
];

const money = (n) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(n || 0));
const readStore = (key, fallback) => {
  try { const value = localStorage.getItem(key); return value ? JSON.parse(value) : fallback; }
  catch { return fallback; }
};
const saveStore = (key, value) => localStorage.setItem(key, JSON.stringify(value));

function App() {
  const [session, setSession] = useState(() => readStore("rt_session_v2", null));
  const role = session?.user?.role || "Donor";
  const [page, setPage] = useState("Overview");
  const [campaigns, setCampaigns] = useState(() => readStore("rt_campaigns_v1", seedCampaigns));
  const [requests, setRequests] = useState(() => readStore("rt_requests_v1", seedRequests));
  const [donations, setDonations] = useState(() => readStore("rt_donations_v1", []));
  const [receipts, setReceipts] = useState(() => readStore("rt_receipts_v1", []));
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState("");
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("UPI");
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const [paymentResult, setPaymentResult] = useState(null);
  const [mobileNav, setMobileNav] = useState(false);
  const [donationForm, setDonationForm] = useState({ name: "", mobile: "", amount: "500", reference: "" });
  const [requestForm, setRequestForm] = useState({ applicant: "", email: "", phone: "", title: "", location: "", category: "Flood", goal: "", reason: "", document: "" });
  const [receiptForm, setReceiptForm] = useState({ campaignId: "", expense: "", amount: "", file: "" });
  const [reportForm, setReportForm] = useState({ campaignId: "", message: "", families: "" });

  useEffect(() => {
    if (!session?.token) return;
    localStorage.setItem("rt_token", session.token);
    let active = true;
    api("/data")
      .then(data => {
        if (!active) return;
        setCampaigns(data.campaigns || seedCampaigns);
        setRequests(data.requests || seedRequests);
        setDonations(data.donations || []);
        setReceipts(data.receipts || []);
      })
      .catch(() => {
        if (active) setNotice("Backend is not connected. Start the backend server and refresh this page.");
      });
    return () => { active = false; };
  }, [session?.token]);

  useEffect(() => {
    if (page !== "My donations" || role !== "Donor" || !session?.token) return;
    let active = true;
    api("/data").then(data => {
      if (!active) return;
      setDonations(data.donations || []);
      setCampaigns(data.campaigns || []);
    }).catch(error => {
      if (active) notify(`Could not load donation history: ${error.message}`);
    });
    return () => { active = false; };
  }, [page, role, session?.token]);

  const totalRaised = campaigns.reduce((sum, c) => sum + c.raised, 0);
  const totalGoal = campaigns.reduce((sum, c) => sum + c.goal, 0);
  const totalSpent = campaigns.reduce((sum, c) => sum + c.spent, 0);
  const pendingRequests = requests.filter(r => r.status === "Pending").length;
  const nav = role === "Donor"
    ? [{ label: "Overview", icon: Home }, { label: "Explore campaigns", icon: HeartHandshake }, { label: "My donations", icon: Wallet }, { label: "Impact & map", icon: MapPin }]
    : role === "NGO"
    ? [{ label: "Overview", icon: Home }, { label: "My campaigns", icon: HeartHandshake }, { label: "Request a campaign", icon: Plus }, { label: "Upload receipts", icon: UploadCloud }, { label: "Impact updates", icon: Activity }]
    : [{ label: "Overview", icon: Home }, { label: "Campaign requests", icon: ClipboardCheck }, { label: "Manage campaigns", icon: HeartHandshake }, { label: "Receipt verification", icon: FileCheck2 }, { label: "Impact reports", icon: BarChart3 }];

  const filteredCampaigns = useMemo(() => campaigns.filter(c =>
    c.status === "Active" && (category === "All" || c.category === category) &&
    `${c.title} ${c.location} ${c.organizer}`.toLowerCase().includes(query.toLowerCase())
  ), [campaigns, category, query]);

  function go(label) { setPage(label); setMobileNav(false); setNotice(""); }
  function signOut() { localStorage.removeItem("rt_token"); localStorage.removeItem("rt_session_v2"); setSession(null); setPage("Overview"); }
  function notify(message) { setNotice(message); window.scrollTo({ top: 0, behavior: "smooth" }); }

  async function submitDonation(e) {
    e.preventDefault();
    const amount = Number(donationForm.amount);
    if (!selected || !donationForm.name.trim() || !/^[0-9]{10}$/.test(donationForm.mobile) || !Number.isInteger(amount) || amount < 1 || amount > 1000000) {
      notify("Enter your name, valid 10-digit mobile number and an amount between ₹1 and ₹10,00,000."); return;
    }
    setPaymentError("");
    setPaymentOpen(true);
  }

  async function confirmDemoPayment() {
    if (!selected || paymentBusy) return;
    setPaymentBusy(true);
    setPaymentError("");
    try {
      const amount = Number(donationForm.amount);
      const result = await api("/donations/demo", { method:"POST", body:JSON.stringify({campaignId:selected.id,name:donationForm.name,mobile:donationForm.mobile,amount,reference:donationForm.reference}) });
      // Reload the saved records from MongoDB so the dashboard and donation history
      // always display the same values as the backend after a successful demo payment.
      // Update the screen immediately from the confirmed server response.
      // Then refresh the donor's records and campaign totals from MongoDB.
      setDonations(old => [result.donation, ...old.filter(d => d.id !== result.donation.id)]);
      setCampaigns(old => old.map(c => c.id === result.campaign.id ? result.campaign : c));
      setPaymentResult({ ...result.donation, paymentMethod });
      setPaymentOpen(false);
      setSelected(null);
      setDonationForm({name:"",mobile:"",amount:"500",reference:""});
      try {
        const freshData = await api("/data");
        setDonations(freshData.donations || []);
        setCampaigns(freshData.campaigns || []);
      } catch (refreshError) {
        console.error("Donation saved, but the dashboard refresh failed:", refreshError);
      }
    } catch (error) {
      // Keep the error inside checkout; a page-level notice would be hidden behind the modal.
      console.error("Demo payment request failed:", error);
      setPaymentError(error.message || "Demo payment could not be completed. Please try again.");
    } finally {
      setPaymentBusy(false);
    }
  }

  async function submitRequest(e) {
    e.preventDefault();
    if (!requestForm.title.trim() || !requestForm.location.trim() || Number(requestForm.goal) <= 0 || !requestForm.reason.trim()) {
      notify("Please complete all required fields with valid contact details and a target amount."); return;
    }
    try {
      const form = new FormData(); ["title","location","category","reason"].forEach(k=>form.append(k,requestForm[k])); form.append("goal",String(Number(requestForm.goal))); if(requestForm.documentObject) form.append("document",requestForm.documentObject);
      const item = await api("/requests", { method:"POST", body:form });
      setRequests(old => [item, ...old]);
      setRequestForm({ applicant: "", email: "", phone: "", title: "", location: "", category: "Flood", goal: "", reason: "", document: "" });
      notify("Campaign request submitted to the database. Admin approval is required.");
      setPage("Overview");
    } catch (error) {
      notify(error.message || "Could not submit the campaign request.");
    }
  }

  async function decideRequest(id, decision) {
    try {
      const result = await api(`/requests/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify({ status: decision })
      });
      setRequests(old => old.map(r => r.id === id ? result.request : r));
      if (result.campaign) setCampaigns(old => [result.campaign, ...old.filter(c => c.id !== result.campaign.id)]);
      notify(decision === "Approved" ? "Request approved. A new campaign has been published." : "Request rejected.");
    } catch (error) {
      notify(error.message || "Could not update the campaign request.");
    }
  }

  async function submitReceipt(e) {
    e.preventDefault();
    if (!receiptForm.campaignId || !receiptForm.expense.trim() || Number(receiptForm.amount) <= 0 || !receiptForm.fileObject) { notify("Choose your campaign, enter the expense details and attach a PDF or image receipt."); return; }
    try {
      const form = new FormData(); form.append("campaignId",receiptForm.campaignId); form.append("expense",receiptForm.expense); form.append("amount",String(Number(receiptForm.amount))); if(receiptForm.fileObject) form.append("file",receiptForm.fileObject);
      const item = await api("/receipts", { method:"POST", body:form });
      setReceipts(old => [item, ...old]);
      setReceiptForm({ campaignId: "", expense: "", amount: "", file: "" });
      notify("Receipt record submitted to the database for admin verification.");
    } catch (error) {
      notify(error.message || "Could not submit the receipt.");
    }
  }

  async function verifyReceipt(id, status) {
    try {
      const result = await api(`/receipts/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify({ status })
      });
      setReceipts(old => old.map(r => r.id === id ? result.receipt : r));
      if (result.campaign) setCampaigns(old => old.map(c => c.id === result.campaign.id ? result.campaign : c));
      notify(`Receipt marked ${status.toLowerCase()}.`);
    } catch (error) {
      notify(error.message || "Could not update the receipt status.");
    }
  }

  async function submitImpact(e) {
    e.preventDefault();
    if (!reportForm.campaignId || !reportForm.message.trim() || Number(reportForm.families) < 0) { notify("Complete the impact update details."); return; }
    try {
      const campaign = await api(`/campaigns/${encodeURIComponent(reportForm.campaignId)}/impact`, {
        method: "POST",
        body: JSON.stringify({ message: reportForm.message, families: Number(reportForm.families) })
      });
      setCampaigns(old => old.map(c => c.id === campaign.id ? campaign : c));
      setReportForm({ campaignId: "", message: "", families: "" });
      notify("Impact update saved to the database.");
    } catch (error) {
      notify(error.message || "Could not publish the impact update.");
    }
  }

  const categories = ["All", "Flood", "Emergency", "Medical", "Cyclone", "Water", "Housing"];

  if (!session?.token) return <AuthScreen onAuthenticated={data => { localStorage.setItem("rt_session_v2",JSON.stringify(data)); localStorage.setItem("rt_token",data.token); setSession(data); setPage("Overview"); }} />;

  return (
    <div className="app">
      <aside className={`sidebar ${mobileNav ? "open" : ""}`}>
        <div className="brand"><span className="brand-icon"><LifeBuoy size={23}/></span><span>Relief<span>Track</span></span></div>
        <div className="workspace-label">WORKSPACE</div>
        <div className="role-switch">
          <label htmlFor="role">Demo workspace</label>
          <div className="role-fixed">{role} account</div>
        </div>
        <nav className="nav-list" aria-label="Main navigation">
          {nav.map(({ label, icon: Icon }) => <button key={label} className={`nav-item ${page === label ? "active" : ""}`} onClick={() => go(label)}><Icon size={18}/><span>{label}</span></button>)}
        </nav>
        <div className="sidebar-bottom">
          <div className="support-card"><div className="support-icon"><HandHeart size={20}/></div><b>Every action matters</b><p>Help communities recover with transparent relief.</p><button onClick={() => go(role === "Donor" ? "Explore campaigns" : "Overview")}>Explore platform <ArrowUpRight size={14}/></button></div>
          <div className="profile"><div className="avatar">{role === "Admin" ? "AD" : role === "NGO" ? "NG" : "DO"}</div><div><b>{session?.user?.name || role}</b><small>{session?.user?.email}</small></div><button title="Sign out" onClick={signOut}><LogOut size={17}/></button></div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <button className="mobile-menu icon-button" onClick={() => setMobileNav(!mobileNav)} aria-label="Toggle menu"><Menu/></button>
          <div className="crumb">Workspace <span>/</span> <b>{page}</b></div>
          <div className="top-actions"><span className="secure-label"><ShieldCheck size={15}/> Transparency first</span><button className="icon-button" aria-label="Notifications" onClick={() => notify("You are all caught up.")}><Bell size={19}/></button><div className="top-avatar">{role.slice(0,1)}</div></div>
        </header>

        <div className="content">
          {notice && <div className="notice" role="status"><CheckCircle2 size={18}/><span>{notice}</span><button onClick={() => setNotice("")} aria-label="Dismiss"><X size={17}/></button></div>}

          {page === "Overview" && <Overview role={role} campaigns={campaigns} totalRaised={totalRaised} totalGoal={totalGoal} totalSpent={totalSpent} pendingRequests={pendingRequests} donations={donations} go={go} />}
          {page === "Explore campaigns" && <section>
            <PageHeading eyebrow="MAKE A DIFFERENCE" title="Explore relief campaigns" subtitle="Review each campaign's funding, verified spending and impact before contributing."/>
            <div className="filter-row"><div className="search-box"><Search size={18}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search campaigns or locations"/></div><div className="select-wrap"><SlidersHorizontal size={16}/><select value={category} onChange={e => setCategory(e.target.value)}>{categories.map(c => <option key={c}>{c}</option>)}</select></div></div>
            <div className="campaign-grid">{filteredCampaigns.map(c => <CampaignCard key={c.id} campaign={c} onDonate={() => setSelected(c)} onDetails={() => { setSelected(c); }}/>)}</div>
            {filteredCampaigns.length === 0 && <Empty title="No campaigns found" text="Try a different search or category."/>}
          </section>}
          {page === "Request a campaign" && <section><PageHeading eyebrow="CAMPAIGN APPLICATION" title="Request permission to organize a campaign" subtitle="Submit your organization's relief plan. Your registered NGO profile will be attached automatically."/><div className="form-layout"><form className="panel form-panel" onSubmit={submitRequest}><h3>Campaign request form</h3><p className="muted">Fields marked * are required.</p><div className="form-grid"><Field label="Campaign title *"><input required value={requestForm.title} onChange={e => setRequestForm({...requestForm,title:e.target.value})} placeholder="e.g. Flood relief for local families"/></Field><Field label="Affected location *"><input required value={requestForm.location} onChange={e => setRequestForm({...requestForm,location:e.target.value})} placeholder="Village, district, state"/></Field><Field label="Relief category *"><select value={requestForm.category} onChange={e => setRequestForm({...requestForm,category:e.target.value})}>{categories.filter(c=>c!=="All").map(c=><option key={c}>{c}</option>)}</select></Field><Field label="Fundraising target (₹) *"><input required type="number" min="1" value={requestForm.goal} onChange={e => setRequestForm({...requestForm,goal:e.target.value})} placeholder="Enter target amount"/></Field><Field label="Registration document"><input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={e => setRequestForm({...requestForm,document:e.target.files?.[0]?.name || "",documentObject:e.target.files?.[0] || null})}/></Field><div className="field full"><label>Reason and relief plan *</label><textarea required rows="5" value={requestForm.reason} onChange={e => setRequestForm({...requestForm,reason:e.target.value})} placeholder="Explain the emergency, people affected, planned activities and expected impact."/></div></div><div className="form-foot"><span><ShieldCheck size={16}/> Admin approval required before publishing.</span><button className="btn primary" type="submit">Submit for verification <ArrowUpRight size={16}/></button></div></form><div className="side-info"><div className="info-card"><div className="info-icon"><ClipboardCheck/></div><h3>What happens next?</h3><ol><li><b>Submit request</b><span>Share your campaign plan and organization details.</span></li><li><b>Admin review</b><span>Admin checks documents, contact details and purpose.</span></li><li><b>Decision</b><span>Approved requests become active campaigns.</span></li></ol></div><div className="warning-card"><AlertTriangle size={19}/><div><b>Important</b><p>Submitting a request does not automatically create a public campaign. Wait for admin approval.</p></div></div></div></div></section>}
          {page === "My donations" && <section><PageHeading eyebrow="DONOR ACCOUNT" title="My donation history" subtitle="Review your contribution records and their campaign status."/><div className="panel table-panel"><div className="panel-head"><h3>Contribution records</h3><span className="count-pill">{donations.length} records</span></div>{donations.length ? <div className="table-scroll"><table><thead><tr><th>Campaign</th><th>Date</th><th>Transaction ID</th><th>Amount</th><th>Payment status</th></tr></thead><tbody>{donations.map(d=><tr key={d.id}><td><b>{d.campaign}</b><small>{d.id}</small></td><td>{d.date}</td><td>{d.reference || "Not provided"}</td><td className="amount">{money(d.amount)}</td><td><Status text={d.status}/></td></tr>)}</tbody></table></div> : <Empty title="No donations yet" text="Explore campaigns and make your first contribution." action={() => go("Explore campaigns")} actionText="Explore campaigns"/>}</div><p className="muted footnote">Demo donation records are stored in the database. No real payment is collected or transferred.</p></section>}
          {page === "Impact & map" && <ImpactPage campaigns={campaigns}/>}
          {page === "Campaign requests" && <section><PageHeading eyebrow="ADMIN REVIEW" title="Campaign applications" subtitle="Verify each request before allowing an applicant to organize a public campaign."/><div className="request-list">{requests.map(r=><article className="panel request-card" key={r.id}><div className="request-top"><div><span className="eyebrow">{r.id} · {r.date}</span><h3>{r.title}</h3><p className="muted">{r.applicant} · {r.location}</p></div><Status text={r.status}/></div><p>{r.reason}</p><div className="request-meta"><span><Users size={15}/> {r.applicant}</span><span><Wallet size={15}/> Target {money(r.goal)}</span><span><FileText size={15}/> {r.document ? <a href={r.document} target="_blank" rel="noreferrer">View document</a> : "No document attached"}</span></div>{r.status === "Pending" && <div className="request-actions"><button className="btn danger-outline" onClick={() => decideRequest(r.id,"Rejected")}><XCircle size={16}/> Reject</button><button className="btn primary" onClick={() => decideRequest(r.id,"Approved")}><Check size={16}/> Verify & approve</button></div>}</article>)}{requests.length===0 && <Empty title="No applications" text="New campaign requests will appear here."/>}</div></section>}
          {page === "Manage campaigns" && <section><PageHeading eyebrow="ADMINISTRATION" title="Campaign management" subtitle="Monitor published campaigns and their current funding status."/><div className="panel table-panel"><div className="table-scroll"><table><thead><tr><th>Campaign</th><th>Organizer</th><th>Raised / Goal</th><th>Utilized</th><th>Status</th></tr></thead><tbody>{campaigns.map(c=><tr key={c.id}><td><b>{c.title}</b><small>{c.location}</small></td><td>{c.organizer}</td><td>{money(c.raised)} / {money(c.goal)}</td><td>{money(c.spent)}</td><td><Status text={c.status}/></td></tr>)}</tbody></table></div></div></section>}
          {page === "Receipt verification" && <section><PageHeading eyebrow="FINANCIAL OVERSIGHT" title="Receipt verification" subtitle="Review expense records submitted by campaign organizers."/><div className="panel table-panel"><div className="table-scroll"><table><thead><tr><th>Campaign</th><th>Expense</th><th>Amount</th><th>Attachment</th><th>Status / action</th></tr></thead><tbody>{receipts.map(r=><tr key={r.id}><td>{campaigns.find(c=>c.id===r.campaignId)?.title || r.campaignId}</td><td>{r.expense}</td><td className="amount">{money(r.amount)}</td><td>{r.file ? <a href={r.file} target="_blank" rel="noreferrer">View receipt</a> : "Not attached"}</td><td>{r.status === "Pending review" ? <div className="inline-actions"><button className="tiny approve" onClick={()=>verifyReceipt(r.id,"Verified")}>Verify</button><button className="tiny reject" onClick={()=>verifyReceipt(r.id,"Rejected")}>Reject</button></div> : <Status text={r.status}/>}</td></tr>)}</tbody></table></div>{receipts.length===0 && <Empty title="No receipts submitted" text="NGO receipt submissions will appear here for review."/>}</div></section>}
          {page === "My campaigns" && <section><PageHeading eyebrow="NGO WORKSPACE" title="Campaign operations" subtitle="Review campaign performance and submit fund usage records."/><div className="campaign-grid">{campaigns.filter(c=>c.organizer === session.user.name || c.organizer === session.user.organization).map(c=><CampaignCard key={c.id} campaign={c} onDonate={()=>{}} onDetails={()=>setSelected(c)} compact/>)}</div><div className="panel form-panel"><h3>Submit fund utilization receipt</h3><form onSubmit={submitReceipt}><div className="form-grid"><Field label="Campaign"><select required value={receiptForm.campaignId} onChange={e=>setReceiptForm({...receiptForm,campaignId:e.target.value})}><option value="">Select campaign</option>{campaigns.filter(c=>c.organizer === session.user.name || c.organizer === session.user.organization).map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select></Field><Field label="Expense description"><input required value={receiptForm.expense} onChange={e=>setReceiptForm({...receiptForm,expense:e.target.value})} placeholder="e.g. Food packets"/></Field><Field label="Expense amount (₹)"><input required type="number" min="1" value={receiptForm.amount} onChange={e=>setReceiptForm({...receiptForm,amount:e.target.value})}/></Field><Field label="Receipt file"><input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={e=>setReceiptForm({...receiptForm,file:e.target.files?.[0]?.name || "",fileObject:e.target.files?.[0] || null})}/></Field></div><button className="btn primary" type="submit">Submit receipt <UploadCloud size={16}/></button></form></div></section>}
          {page === "Upload receipts" && <section><PageHeading eyebrow="NGO WORKSPACE" title="Fund utilization receipts" subtitle="Submit each expense with its supporting receipt for admin review."/><div className="panel form-panel"><h3>New expense record</h3><form onSubmit={submitReceipt}><div className="form-grid"><Field label="Campaign"><select required value={receiptForm.campaignId} onChange={e=>setReceiptForm({...receiptForm,campaignId:e.target.value})}><option value="">Select campaign</option>{campaigns.filter(c=>c.organizer === session.user.name || c.organizer === session.user.organization).map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select></Field><Field label="Expense description"><input required value={receiptForm.expense} onChange={e=>setReceiptForm({...receiptForm,expense:e.target.value})}/></Field><Field label="Amount (₹)"><input required type="number" min="1" value={receiptForm.amount} onChange={e=>setReceiptForm({...receiptForm,amount:e.target.value})}/></Field><Field label="Receipt file"><input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={e=>setReceiptForm({...receiptForm,file:e.target.files?.[0]?.name || "",fileObject:e.target.files?.[0] || null})}/></Field></div><button className="btn primary" type="submit">Submit receipt <UploadCloud size={16}/></button></form></div><ReceiptList receipts={receipts}/></section>}
          {page === "Impact updates" && <section><PageHeading eyebrow="COMMUNITY IMPACT" title="Publish an impact update" subtitle="Tell donors what was delivered and how many families received support."/><div className="panel form-panel"><form onSubmit={submitImpact}><div className="form-grid"><Field label="Campaign"><select required value={reportForm.campaignId} onChange={e=>setReportForm({...reportForm,campaignId:e.target.value})}><option value="">Select campaign</option>{campaigns.filter(c=>c.organizer === session.user.name || c.organizer === session.user.organization).map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select></Field><Field label="Additional families helped"><input type="number" min="0" value={reportForm.families} onChange={e=>setReportForm({...reportForm,families:e.target.value})} placeholder="0"/></Field><div className="field full"><label>Impact update</label><textarea rows="4" required value={reportForm.message} onChange={e=>setReportForm({...reportForm,message:e.target.value})} placeholder="Describe aid delivered, location and outcomes."/></div></div><button className="btn primary" type="submit">Publish impact update <ArrowUpRight size={16}/></button></form></div><ImpactPage campaigns={campaigns}/></section>}
          {page === "Impact reports" && <ImpactPage campaigns={campaigns}/>}
        </div>
        <footer className="footer"><span><LifeBuoy size={16}/> ReliefTrack</span><span>Transparent relief coordination · College project prototype</span><span>© 2026</span></footer>
      </main>

      {mobileNav && <button className="scrim" onClick={()=>setMobileNav(false)} aria-label="Close navigation"/>}
      {selected && <div className="modal-backdrop" onClick={()=>setSelected(null)}><div className="modal" role="dialog" aria-modal="true" aria-label="Campaign details" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setSelected(null)} aria-label="Close"><X/></button><span className="eyebrow">CAMPAIGN TRANSPARENCY</span><h2>{selected.title}</h2><p className="muted">{selected.location} · Organized by {selected.organizer}</p><Status text={selected.verified ? "Verified organizer" : "Verification pending"}/><div className="detail-stats"><div><small>Funds received</small><b>{money(selected.raised)}</b></div><div><small>Verified expenses</small><b>{money(selected.spent)}</b></div><div><small>Unspent balance</small><b>{money(Math.max(0,selected.raised-selected.spent))}</b></div></div><p>{selected.description}</p><h3>Fund utilization breakdown</h3>{selected.expenses.length ? selected.expenses.map((x,i)=><div className="expense-row" key={i}><span>{x.label}<small>{x.receipt}</small></span><b>{money(x.amount)}</b><Status text={x.status}/></div>) : <p className="muted">No expense receipts have been submitted yet.</p>}<h3>Impact updates</h3>{selected.updates.length ? <ul className="updates">{selected.updates.map((u,i)=><li key={i}>{u}</li>)}</ul> : <p className="muted">No impact updates published yet.</p>}{role==="Donor" && <button className="btn primary full" onClick={()=>{setDonationForm({...donationForm});setSelected(selected);}}>Donate using this campaign</button>}{role==="Donor" && <form className="donate-inline" onSubmit={submitDonation}><h3>Make a contribution</h3><div className="form-grid"><Field label="Your name"><input required value={donationForm.name} onChange={e=>setDonationForm({...donationForm,name:e.target.value})}/></Field><Field label="Mobile number"><input required maxLength="10" value={donationForm.mobile} onChange={e=>setDonationForm({...donationForm,mobile:e.target.value.replace(/\D/g,"")})}/></Field><Field label="Amount (₹)"><input required type="number" min="1" value={donationForm.amount} onChange={e=>setDonationForm({...donationForm,amount:e.target.value})}/></Field><Field label="Donation reference (optional)"><input value={donationForm.reference} onChange={e=>setDonationForm({...donationForm,reference:e.target.value})} placeholder="Unique transaction/reference ID"/></Field></div><p className="muted">Secure demo checkout: choose a simulated payment method on the next screen. No real money is collected or transferred.</p><button className="btn primary full" type="submit">Continue to payment <ArrowUpRight size={15}/></button></form>}</div></div>}
      {paymentOpen && <div className="modal-backdrop" onClick={()=>!paymentBusy && setPaymentOpen(false)}><div className="modal payment-modal" role="dialog" aria-modal="true" aria-label="Demo payment checkout" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>!paymentBusy && setPaymentOpen(false)} aria-label="Close"><X/></button><span className="eyebrow">RELIEFTRACK DEMO CHECKOUT</span><h2>Complete your contribution</h2><p className="muted">This is a simulated payment. No bank, UPI or card will be charged.</p><div className="payment-total"><small>Amount to pay</small><strong>{money(donationForm.amount)}</strong><span>{selected?.title}</span></div><h3>Choose a demo payment method</h3><div className="payment-methods">{["UPI","Debit / Credit Card","Net Banking"].map(method=><button type="button" key={method} className={paymentMethod===method?"payment-method active":"payment-method"} onClick={()=>setPaymentMethod(method)}><span>{method==="UPI"?"▣":method==="Debit / Credit Card"?"▤":"⌂"}</span>{method}{paymentMethod===method&&<CheckCircle2 size={17}/>}</button>)}</div><div className="demo-info"><ShieldCheck size={18}/><span><b>Demo transaction only</b><br/>Clicking the button records a successful simulated transaction in your project database. It does not transfer real money.</span></div>{paymentError && <div className="payment-error" role="alert"><b>Payment could not be recorded</b><span>{paymentError}</span><small>Check that the backend is running and that you are logged in, then try again.</small></div>}<button className="btn primary full" disabled={paymentBusy} onClick={confirmDemoPayment}>{paymentBusy?"Processing demo payment…":`Pay ${money(donationForm.amount)} (Demo)`}</button><button className="text-button payment-cancel" disabled={paymentBusy} onClick={()=>setPaymentOpen(false)}>Cancel payment</button></div></div>}
      {paymentResult && <div className="modal-backdrop" onClick={()=>setPaymentResult(null)}><div className="modal payment-success" role="dialog" aria-modal="true" aria-label="Demo payment successful" onClick={e=>e.stopPropagation()}><div className="success-mark"><Check size={34}/></div><span className="eyebrow">DEMO TRANSACTION COMPLETE</span><h2>Payment Successful!</h2><p className="muted">Your simulated donation has been recorded successfully.</p><div className="success-amount">{money(paymentResult.amount)}</div><div className="transaction-details"><div><span>Transaction ID</span><b>{paymentResult.reference}</b></div><div><span>Payment method</span><b>{paymentResult.paymentMethod}</b></div><div><span>Campaign</span><b>{paymentResult.campaign}</b></div><div><span>Payment status</span><b className="paid-status">SUCCESS (DEMO)</b></div></div><div className="demo-info"><ShieldCheck size={18}/><span>No real money was transferred. This is a simulated transaction for the ReliefTrack project.</span></div><button className="btn primary full" onClick={()=>{setPaymentResult(null);setPage("My donations");setNotice("Demo transaction saved. Your donation is visible in My Donations and campaign funding.");}}>View My Donations</button><button className="text-button payment-cancel" onClick={()=>setPaymentResult(null)}>Close receipt</button></div></div>}
    </div>
  );
}

function PageHeading({eyebrow,title,subtitle}) { return <div className="page-heading"><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{subtitle}</p></div>; }
function Field({label,children}) { return <div className="field"><label>{label}</label>{children}</div>; }
function Status({text}) { const type = /verified|approved|active|success|demo recorded/i.test(text) ? "good" : /rejected/i.test(text) ? "bad" : "pending"; return <span className={`status ${type}`}><i/> {text}</span>; }
function Empty({title,text,action,actionText}) { return <div className="empty"><div className="empty-icon"><FileText/></div><b>{title}</b><p>{text}</p>{action && <button className="btn primary" onClick={action}>{actionText}</button>}</div>; }

function Stat({label,value,sub,icon:Icon,trend}) { return <article className="stat-card"><div className="stat-top"><span>{label}</span><span className="stat-icon"><Icon size={19}/></span></div><strong>{value}</strong><small>{trend && <em><ArrowUpRight size={13}/>{trend}</em>} {sub}</small></article>; }

function Overview({role,campaigns,totalRaised,totalGoal,totalSpent,pendingRequests,donations,go}) {
  const active = campaigns.filter(c=>c.status==="Active").length;
  return <section><div className="welcome"><div><span className="eyebrow">TUESDAY, 17 NOVEMBER 2026</span><h1>{role==="Admin"?"Good evening, Admin":role==="NGO"?"Welcome, relief partner":"Welcome to ReliefTrack"}</h1><p>{role==="Admin"?"Review applications, verify fund usage and monitor relief activity.":role==="NGO"?"Coordinate campaigns and keep donors informed with verified updates.":"See where help is needed, check campaign transparency and make a difference."}</p></div><div className="welcome-art"><div className="art-circle"><HeartHandshake size={48}/></div><span>Relief with accountability</span></div></div>
    <div className="stats-grid"><Stat label="Total donations raised" value={money(totalRaised)} sub="Across active campaigns" icon={CircleDollarSign} trend="Campaign funds"/><Stat label="Active campaigns" value={active} sub="Open for contributions" icon={HeartHandshake}/><Stat label="Funds utilized" value={money(totalSpent)} sub="Expense records submitted" icon={Wallet}/><Stat label={role==="Admin"?"Requests awaiting review":"Families supported"} value={role==="Admin"?pendingRequests:campaigns.reduce((s,c)=>s+c.families,0).toLocaleString("en-IN")} sub={role==="Admin"?"Need admin attention":"Reported by organizers"} icon={role==="Admin"?ClipboardCheck:Users}/></div>
    <div className="overview-grid"><div className="panel"><div className="panel-head"><div><h3>Campaign funding overview</h3><p className="muted">Raised compared with fundraising targets</p></div><button className="text-button" onClick={()=>go(role==="Admin"?"Manage campaigns":"Explore campaigns")}>View all <ArrowUpRight size={15}/></button></div><div className="funding-summary"><b>{money(totalRaised)}</b><span>of {money(totalGoal)} goal</span></div><div className="progress large"><span style={{width:`${Math.min(100,totalGoal?totalRaised/totalGoal*100:0)}%`}}/></div><div className="progress-bottom"><span>{Math.round(totalRaised/Math.max(totalGoal,1)*100)}% of target reached</span><span>{money(Math.max(0,totalGoal-totalRaised))} remaining</span></div><div className="mini-campaigns">{campaigns.slice(0,3).map(c=><div className="mini-campaign" key={c.id}><div className="mini-mark">{c.category.slice(0,1)}</div><div className="mini-info"><b>{c.title}</b><small>{c.location}</small><div className="progress"><span style={{width:`${Math.min(100,c.raised/c.goal*100)}%`}}/></div></div><strong>{Math.round(c.raised/c.goal*100)}%</strong></div>)}</div></div>
    <div className="panel transparency-panel"><div className="panel-head"><div><h3>Fund transparency</h3><p className="muted">Current reported fund position</p></div><ShieldCheck className="green-icon"/></div><div className="trans-row"><span>Funds received</span><b>{money(totalRaised)}</b></div><div className="trans-row"><span>Reported expenses</span><b>{money(totalSpent)}</b></div><div className="trans-row balance"><span>Remaining balance</span><b>{money(Math.max(0,totalRaised-totalSpent))}</b></div><div className="verification-note"><BadgeCheck size={17}/><span>Receipt status is shown separately on each campaign. Pending expenses are not treated as verified.</span></div><button className="btn secondary full" onClick={()=>go(role==="Admin"?"Receipt verification":"Explore campaigns")}>Review transparency <ArrowUpRight size={15}/></button></div></div>
    {role==="Admin" && <div className="panel admin-callout"><div className="callout-icon"><ClipboardCheck/></div><div><b>{pendingRequests} campaign request{pendingRequests===1?"":"s"} awaiting review</b><p>Check applicant details and supporting documents before approval.</p></div><button className="btn primary" onClick={()=>go("Campaign requests")}>Review requests <ArrowUpRight size={15}/></button></div>}
    {role==="Donor" && <div className="section-title-row"><div><span className="eyebrow">DISCOVER</span><h2>Campaigns needing support</h2></div><button className="text-button" onClick={()=>go("Explore campaigns")}>See all campaigns <ArrowUpRight size={15}/></button></div>}
    {role==="Donor" && <div className="campaign-grid">{campaigns.slice(0,3).map(c=><CampaignCard key={c.id} campaign={c} onDonate={()=>go("Explore campaigns")} onDetails={()=>go("Explore campaigns")} compact/>)}</div>}
    {role==="NGO" && <div className="admin-callout panel"><div className="callout-icon"><UploadCloud/></div><div><b>Keep donors informed</b><p>Submit expense receipts and publish impact updates for campaigns you manage.</p></div><button className="btn primary" onClick={()=>go("Upload receipts")}>Submit receipt <ArrowUpRight size={15}/></button></div>}
  </section>;
}

function CampaignCard({campaign:c,onDonate,onDetails,compact=false}) {
  const pct=Math.min(100,Math.round(c.raised/Math.max(1,c.goal)*100));
  return <article className="campaign-card"><div className={`campaign-banner ${c.category.toLowerCase()}`}><span className="campaign-category">{c.category} relief</span><span className="banner-symbol"><HandHeart size={35}/></span></div><div className="campaign-card-body"><div className="campaign-location"><MapPin size={13}/>{c.location}</div><h3>{c.title}</h3><p>{c.description}</p><div className="organizer"><BadgeCheck size={14}/>{c.organizer}</div><div className="progress"><span style={{width:`${pct}%`}}/></div><div className="campaign-money"><b>{money(c.raised)}</b><span>{pct}% funded</span></div><div className="campaign-meta"><span>Goal {money(c.goal)}</span><span>{c.families.toLocaleString("en-IN")} families reached</span></div><div className="card-actions"><button className="btn secondary" onClick={onDetails}>Transparency <FileCheck2 size={15}/></button>{!compact && <button className="btn primary" onClick={onDonate}>Donate <ArrowUpRight size={15}/></button>}</div></div></article>;
}

function ImpactPage({campaigns}) {
  const places=[{name:"Vijayawada",district:"NTR District",families:840,aid:"Food, water and shelter",level:"High"},{name:"Guntur",district:"Guntur District",families:460,aid:"Food kits and blankets",level:"Medium"},{name:"Eluru",district:"Eluru District",families:320,aid:"Medical support",level:"Medium"},{name:"Machilipatnam",district:"Krishna District",families:190,aid:"Emergency kits",level:"High"}];
  return <section><PageHeading eyebrow="FIELD IMPACT" title="Impact & affected areas" subtitle="A snapshot of relief locations and aid distribution reported by campaign organizers."/><div className="impact-layout"><div className="panel map-panel"><div className="panel-head"><div><h3>Affected area overview</h3><p className="muted">Illustrative Andhra Pradesh relief locations</p></div><span className="map-key"><i/> Aid reported</span></div><div className="map-illustration"><div className="map-water water-one"/><div className="map-water water-two"/><div className="map-road road-one"/><div className="map-road road-two"/><div className="map-region"><span className="map-label label-vij"><i/>Vijayawada</span><span className="map-label label-gun"><i/>Guntur</span><span className="map-label label-elu"><i/>Eluru</span><span className="map-label label-mac"><i/>Machilipatnam</span><span className="map-caption">ANDHRA PRADESH</span></div></div><p className="map-disclaimer">Map-style illustration for the frontend prototype; not a live geographic or GPS heatmap.</p></div><div className="panel impact-total"><span className="eyebrow">REPORTED REACH</span><strong>{campaigns.reduce((s,c)=>s+c.families,0).toLocaleString("en-IN")}</strong><span>families supported</span><div className="impact-divider"/><b>{campaigns.length} active campaign records</b><p>Impact totals depend on updates submitted by organizers.</p></div></div><div className="panel table-panel area-table"><div className="panel-head"><h3>Relief distribution summary</h3></div><div className="table-scroll"><table><thead><tr><th>Location</th><th>Families reached</th><th>Aid delivered</th><th>Priority</th></tr></thead><tbody>{places.map(p=><tr key={p.name}><td><b>{p.name}</b><small>{p.district}</small></td><td>{p.families}</td><td>{p.aid}</td><td><Status text={p.level}/></td></tr>)}</tbody></table></div></div></section>;
}

function ReceiptList({receipts}) { return <div className="panel table-panel receipt-list"><div className="panel-head"><h3>Submitted receipt records</h3></div>{receipts.length ? receipts.map(r=><div className="expense-row" key={r.id}><span>{r.expense}<small>{r.file||"No file attached"} · {r.date}</small></span><b>{money(r.amount)}</b><Status text={r.status}/></div>) : <Empty title="No receipt records" text="Submitted expense receipts will be listed here."/>}</div>; }


function AuthScreen({onAuthenticated}) {
  const [mode,setMode]=useState("login"), [form,setForm]=useState({name:"",email:"",password:"",phone:"",role:"Donor",organization:""}), [error,setError]=useState(""), [busy,setBusy]=useState(false);
  async function submit(e){e.preventDefault();setError("");setBusy(true);try{const data=await api(mode==="login"?"/auth/login":"/auth/register",{method:"POST",body:JSON.stringify(form)});onAuthenticated(data);}catch(err){setError(err.message);}finally{setBusy(false);}}
  return <div style={{minHeight:"100vh",display:"grid",placeItems:"center",padding:24,background:"linear-gradient(135deg,#eef8f2,#f8fbf9)"}}><form onSubmit={submit} style={{width:"min(100%,470px)",background:"white",padding:32,borderRadius:20,boxShadow:"0 18px 60px #164b3218",border:"1px solid #e3eee7"}}><div style={{display:"flex",alignItems:"center",gap:12,marginBottom:22}}><div style={{background:"#e6f5ec",color:"#16845b",padding:12,borderRadius:13}}>♥</div><div><h2 style={{margin:0,color:"#173b2d"}}>ReliefTrack</h2><small style={{color:"#698074"}}>Transparent relief coordination</small></div></div><h2 style={{marginBottom:6}}>{mode==="login"?"Welcome back":"Create your account"}</h2><p style={{color:"#718078",marginTop:0}}>Sign in securely to access your workspace.</p>{mode==="register"&&<><label style={authLabel}>Full name</label><input style={authInput} required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/><label style={authLabel}>Mobile number</label><input style={authInput} required maxLength="10" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value.replace(/\D/g,"")})}/><label style={authLabel}>Account type</label><select style={authInput} value={form.role} onChange={e=>setForm({...form,role:e.target.value})}><option>Donor</option><option>NGO</option></select>{form.role==="NGO"&&<><label style={authLabel}>Organization name</label><input style={authInput} required value={form.organization} onChange={e=>setForm({...form,organization:e.target.value})}/></>}</>}<label style={authLabel}>Email address</label><input style={authInput} type="email" required value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/><label style={authLabel}>Password {mode==="register"?"(at least 8 characters)":""}</label><input style={authInput} type="password" minLength={mode==="register"?8:1} required value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/>{error&&<p style={{color:"#b42318",background:"#fff0ee",padding:10,borderRadius:8}}>{error}</p>}<button disabled={busy} style={{width:"100%",padding:14,marginTop:18,border:0,borderRadius:10,background:"#16845b",color:"white",fontWeight:700,cursor:"pointer"}}>{busy?"Please wait…":mode==="login"?"Sign in":"Create account"}</button><p style={{textAlign:"center",color:"#718078",marginBottom:0}}>{mode==="login"?"New to ReliefTrack? ":"Already registered? "}<button type="button" onClick={()=>{setMode(mode==="login"?"register":"login");setError("");}} style={{border:0,background:"none",color:"#16845b",fontWeight:700,cursor:"pointer"}}>{mode==="login"?"Create account":"Sign in"}</button></p></form></div>;
}
const authLabel={display:"block",fontSize:13,fontWeight:650,margin:"13px 0 6px",color:"#355446"};
const authInput={width:"100%",padding:12,border:"1px solid #dce8e0",borderRadius:9,background:"#fff",boxSizing:"border-box"};

export default App;
