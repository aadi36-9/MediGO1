'use client'

import { useMemo, useState } from "react";
import { QRCodeSVG } from "qrcode.react";

type Tab = "overview" | "passport" | "records" | "care" | "travel";

export type PatientProfile = {
  name: string
  email?: string
  bloodGroup: string
  allergies: string[]
  conditions: string[]
  medications: string[]
}

const defaultPatient = {
  id: "482190357716",
  name: "Rohan Deshmukh",
  dob: "12 March 1994",
  bloodGroup: "B+",
  allergies: ["Penicillin"],
  conditions: ["Type 2 diabetes"],
  medications: ["Metformin 500mg"],
  emergencyContact: "Meera Deshmukh · Spouse · +91 98765 00013",
};

const hospitals = [
  { id: "h1", name: "Ruby Hall Clinic", distance: "2.1 km", phone: "020 6645 5100" },
  { id: "h2", name: "KEM Hospital", distance: "2.8 km", phone: "020 2621 7300" },
  { id: "h3", name: "Sahyadri Hospital, Deccan", distance: "3.3 km", phone: "020 6721 3000" },
  { id: "h4", name: "Deenanath Mangeshkar Hospital", distance: "4.7 km", phone: "020 4015 1000" },
];

const stays: Record<string, number> = {
  "Knee replacement": 10,
  "Cardiac bypass (CABG)": 14,
  "Cataract surgery": 3,
  "Dental implants": 5,
  "IVF cycle": 12,
};

const destinations = [
  "Apollo Hospitals, Chennai",
  "Medanta, Gurugram",
  "Narayana Health, Bengaluru",
  "Tata Memorial, Mumbai",
];

function AppIcon({ name, className = "h-5 w-5" }: { name: string; className?: string }) {
  const paths: Record<string, React.ReactNode> = {
    arrow: <path d="M5 12h14m-5-5 5 5-5 5" />,
    calendar: <path d="M7 3v3m10-3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v14H4V6a1 1 0 0 1 1-1Z" />,
    card: <path d="M4 5h16v14H4zM4 9h16m-12 4h4m-4 3h7" />,
    check: <path d="m5 12 4 4L19 6" />,
    file: <path d="M6 3h8l4 4v14H6V3Zm8 0v5h5M9 13h6m-6 4h6" />,
    home: <path d="m3 11 9-8 9 8v10h-6v-6H9v6H3V11Z" />,
    hospital: <path d="M4 21V5h16v16M9 5V2h6v3m-3 4v6m-3-3h6M8 21v-3h8v3" />,
    plane: <path d="m21 16-8-4V5.5a1.5 1.5 0 0 0-3 0V12l-7 4v2l7-2v4l-2 1v1l3.5-.5L15 22v-1l-2-1v-4l8 2v-2Z" />,
    plus: <path d="M12 5v14M5 12h14" />,
    share: <path d="M8 12 16 7m-8 5 8 5M18 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4ZM6 10a2 2 0 1 1 0 4 2 2 0 0 1 0-4Zm12 6a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z" />,
    shield: <path d="M12 3 5 6v5c0 4.5 2.8 8.5 7 10 4.2-1.5 7-5.5 7-10V6l-7-3Zm-3 9 2 2 4-4" />,
    upload: <path d="M12 16V4m-4 4 4-4 4 4M5 14v6h14v-6" />,
  };
  return (
    <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {paths[name]}
    </svg>
  );
}

const nav: { id: Tab; label: string; icon: string }[] = [
  { id: "overview", label: "Overview", icon: "home" },
  { id: "passport", label: "Health ID", icon: "card" },
  { id: "records", label: "Records", icon: "file" },
  { id: "care", label: "Find care", icon: "hospital" },
  { id: "travel", label: "Travel plan", icon: "plane" },
];

function Panel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-[#e5ded3] bg-white p-5 shadow-[0_8px_30px_rgba(55,49,39,0.05)] ${className}`}>{children}</div>;
}

function Label({ children }: { children: React.ReactNode }) {
  return <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#948d82]">{children}</p>;
}

export default function PatientApp({
  onExit,
  profile,
}: {
  onExit: () => void
  profile?: PatientProfile | null
}) {
  const patient = {
    ...defaultPatient,
    ...profile,
    id: profile ? "Pending assignment" : defaultPatient.id,
    dob: profile ? "Profile verified" : defaultPatient.dob,
    emergencyContact: profile ? "Add an emergency contact in profile settings" : defaultPatient.emergencyContact,
  };
  const [tab, setTab] = useState<Tab>("overview");
  const [visits, setVisits] = useState([
    { id: "v1", date: "2 Nov 2026", hospital: "Ruby Hall Clinic", doctor: "Dr A. Kulkarni", diagnosis: "Routine diabetes review", status: "pending" },
    { id: "v2", date: "19 Aug 2026", hospital: "Sahyadri Hospital", doctor: "Dr S. Joshi", diagnosis: "Seasonal viral fever", status: "approved" },
  ]);
  const [reports, setReports] = useState<string[]>([]);
  const [shareFields, setShareFields] = useState(["Name", "Blood group", "Allergies"]);
  const [shareOpen, setShareOpen] = useState(false);
  const [consent, setConsent] = useState(false);
  const [expiry, setExpiry] = useState("24 hours");
  const [booking, setBooking] = useState<string | null>(null);
  const [booked, setBooked] = useState<string | null>(null);
  const [procedure, setProcedure] = useState("Knee replacement");
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState(destinations[0]);
  const [travelDate, setTravelDate] = useState("");
  const [tripReady, setTripReady] = useState(false);

  const qrValue = useMemo(
    () => JSON.stringify({ type: "MediGo HealthID", id: patient.id, fields: shareFields, expires: expiry }),
    [shareFields, expiry],
  );

  const go = (next: Tab) => {
    setTab(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const renderOverview = () => (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <Label>Patient workspace</Label>
          <h1 className="mt-2 font-serif text-3xl text-[#2b2a26] sm:text-4xl">Good morning, {patient.name.split(" ")[0]}.</h1>
          <p className="mt-1 text-sm text-[#777168]">Here is what is happening with your care journey.</p>
        </div>
        <span className="w-fit rounded-full bg-[#f1e7d6] px-3 py-1.5 text-xs font-semibold text-[#806024]">{profile ? "Email verified · profile secured" : "Demo patient · synthetic data"}</span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.2fr_.8fr]">
        <Panel className="relative overflow-hidden bg-[#302e2a] text-white">
          <div className="absolute -right-12 -top-12 h-44 w-44 rounded-full border-[30px] border-white/[0.04]" />
          <Label>Next appointment</Label>
          <div className="relative mt-5 flex items-center gap-4">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[#cfa657] text-[#302e2a]"><AppIcon name="calendar" /></span>
            <div>
              <h2 className="text-lg font-bold">Diabetes follow-up</h2>
              <p className="mt-1 text-sm text-white/60">14 December 2026 · 10:30</p>
              <p className="text-sm text-white/60">Ruby Hall Clinic</p>
            </div>
          </div>
          <button onClick={() => go("care")} className="relative mt-6 flex items-center gap-2 text-sm font-semibold text-[#dec184]">
            View appointment <AppIcon name="arrow" className="h-4 w-4" />
          </button>
        </Panel>
        <Panel>
          <div className="flex items-center justify-between">
            <Label>Health ID</Label>
            <span className="flex items-center gap-1 text-xs font-semibold text-[#806024]"><AppIcon name="shield" className="h-4 w-4" /> Active</span>
          </div>
          <p className="mt-5 font-mono text-xl tracking-[0.12em] text-[#393731]">{profile ? "ID generating" : "4821 9035 7716"}</p>
          <p className="mt-2 text-sm text-[#777168]">Emergency information is ready to share with your consent.</p>
          <button onClick={() => go("passport")} className="mt-5 rounded-full border border-[#d8c9ae] px-4 py-2 text-xs font-bold text-[#806024]">Open health card</button>
        </Panel>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          ["Records", "2", "1 entry needs approval", "records", "file"],
          ["Saved care", "4", "Hospitals near Pune", "care", "hospital"],
          ["Travel plan", "Draft", "Complete trip details", "travel", "plane"],
        ].map(([title, value, detail, target, icon]) => (
          <button key={title} onClick={() => go(target as Tab)} className="rounded-2xl border border-[#e5ded3] bg-white p-5 text-left transition hover:-translate-y-0.5 hover:border-[#cdb98f] hover:shadow-lg">
            <div className="flex items-center justify-between">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#f2eadc] text-[#9b7028]"><AppIcon name={icon} className="h-4 w-4" /></span>
              <AppIcon name="arrow" className="h-4 w-4 text-[#aaa297]" />
            </div>
            <p className="mt-6 text-2xl font-bold text-[#302e2a]">{value}</p>
            <p className="text-sm font-semibold text-[#514e48]">{title}</p>
            <p className="mt-1 text-xs text-[#8b857c]">{detail}</p>
          </button>
        ))}
      </div>

      <Panel>
        <div className="flex items-center justify-between">
          <div><Label>Your care journey</Label><h2 className="mt-1 text-lg font-bold">Preparation checklist</h2></div>
          <span className="text-sm font-bold text-[#9b7028]">2 of 4 complete</span>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-4">
          {["Health profile", "Provider shortlist", "Clinical review", "Travel confirmed"].map((item, index) => (
            <div key={item} className={`rounded-xl border p-3 ${index < 2 ? "border-[#d7c49e] bg-[#faf5ea]" : "border-[#e8e3db] bg-[#fbfaf8]"}`}>
              <span className={`grid h-6 w-6 place-items-center rounded-full text-xs font-bold ${index < 2 ? "bg-[#a47628] text-white" : "border border-[#cec7bc] text-[#8c857a]"}`}>
                {index < 2 ? <AppIcon name="check" className="h-3.5 w-3.5" /> : index + 1}
              </span>
              <p className="mt-3 text-xs font-semibold">{item}</p>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );

  const renderPassport = () => {
    const options = ["Name", "Blood group", "Allergies", "Conditions", "Medications", "Emergency contact", "Visit history"];
    return (
      <div className="space-y-5">
        <div><Label>Patient-owned identity</Label><h1 className="mt-2 font-serif text-4xl text-[#2b2a26]">Health ID</h1></div>
        <div className="grid gap-5 lg:grid-cols-[.85fr_1.15fr]">
          <Panel className="overflow-hidden bg-gradient-to-br from-[#393631] to-[#1f1e1b] text-white">
            <div className="flex items-start justify-between">
              <div><p className="text-xs uppercase tracking-[0.2em] text-white/50">MediGo Health ID</p><h2 className="mt-2 text-2xl font-bold">{patient.name}</h2></div>
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#cfa657] text-[#302e2a]"><AppIcon name="plus" /></span>
            </div>
            <p className="mt-6 font-mono text-xl tracking-[0.14em]">{profile ? "ID generating" : "4821 9035 7716"}</p>
            <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
              <div><p className="text-xs text-white/45">Blood group</p><p className="mt-1 font-bold text-[#e2bb6b]">{patient.bloodGroup}</p></div>
              <div><p className="text-xs text-white/45">Date of birth</p><p className="mt-1">{patient.dob}</p></div>
            </div>
            <div className="mt-6 flex justify-center rounded-xl bg-white p-4">
              <QRCodeSVG value={qrValue} size={170} fgColor="#2b2a26" />
            </div>
            <p className="mt-3 text-center text-xs text-white/45">Emergency summary · patient controlled</p>
          </Panel>
          <div className="space-y-5">
            <Panel>
              <div className="flex items-center justify-between">
                <div><Label>Emergency summary</Label><h2 className="mt-1 text-lg font-bold">Critical information</h2></div>
                <AppIcon name="shield" className="h-6 w-6 text-[#9b7028]" />
              </div>
              <dl className="mt-5 grid grid-cols-[130px_1fr] gap-y-3 text-sm">
                <dt className="text-[#898279]">Allergies</dt><dd className="font-semibold text-[#8a4f3d]">{patient.allergies.join(", ")}</dd>
                <dt className="text-[#898279]">Conditions</dt><dd>{patient.conditions.join(", ")}</dd>
                <dt className="text-[#898279]">Medications</dt><dd>{patient.medications.join(", ")}</dd>
                <dt className="text-[#898279]">Emergency contact</dt><dd>{patient.emergencyContact}</dd>
              </dl>
            </Panel>
            <Panel>
              <div className="flex items-center justify-between">
                <div><Label>Consent-controlled access</Label><h2 className="mt-1 text-lg font-bold">Share selected records</h2></div>
                <AppIcon name="share" className="h-5 w-5 text-[#9b7028]" />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                {options.map((field) => (
                  <label key={field} className="flex items-center gap-2 rounded-xl bg-[#f8f5ef] p-2.5 text-xs font-medium">
                    <input
                      type="checkbox"
                      className="accent-[#a47628]"
                      checked={shareFields.includes(field)}
                      onChange={() => setShareFields((current) => current.includes(field) ? current.filter((item) => item !== field) : [...current, field])}
                    />
                    {field}
                  </label>
                ))}
              </div>
              <div className="mt-3 flex gap-2">
                <select value={expiry} onChange={(event) => setExpiry(event.target.value)} className="min-w-0 flex-1 rounded-xl border border-[#ded7cc] bg-white px-3 py-2.5 text-sm outline-none">
                  <option>1 hour</option><option>24 hours</option><option>7 days</option>
                </select>
                <button disabled={!shareFields.length} onClick={() => setShareOpen(true)} className="rounded-xl bg-[#302e2a] px-4 text-sm font-bold text-white disabled:opacity-40">Create share QR</button>
              </div>
            </Panel>
          </div>
        </div>
        {shareOpen && (
          <div className="fixed inset-0 z-50 grid place-items-center bg-[#211f1b]/65 p-4 backdrop-blur-sm" onClick={() => setShareOpen(false)}>
            <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl" onClick={(event) => event.stopPropagation()}>
              <span className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-[#f1e7d6] text-[#9b7028]"><AppIcon name="shield" /></span>
              <h2 className="mt-4 font-serif text-2xl">Confirm record sharing</h2>
              <p className="mt-2 text-sm leading-6 text-[#777168]">This QR will share {shareFields.length} selected fields and expire in {expiry}.</p>
              <label className="mt-4 flex items-start gap-2 rounded-xl bg-[#f8f5ef] p-3 text-left text-xs leading-5">
                <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} className="mt-1 accent-[#a47628]" />
                I consent to sharing these fields with whoever scans this QR until it expires.
              </label>
              {consent && <div className="mx-auto mt-4 w-fit rounded-xl border border-[#e5ded3] p-3"><QRCodeSVG value={qrValue} size={170} /></div>}
              <button disabled={!consent} onClick={() => setShareOpen(false)} className="mt-5 w-full rounded-xl bg-[#302e2a] py-3 text-sm font-bold text-white disabled:opacity-35">Done</button>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderRecords = () => (
    <div className="space-y-5">
      <div><Label>Patient-controlled history</Label><h1 className="mt-2 font-serif text-4xl text-[#2b2a26]">Medical records</h1></div>
      <div className="grid gap-5 lg:grid-cols-[1.2fr_.8fr]">
        <div className="space-y-3">
          {visits.map((visit) => (
            <Panel key={visit.id}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-bold text-[#393731]">{visit.diagnosis}</p>
                  <p className="mt-1 text-sm text-[#777168]">{visit.hospital} · {visit.doctor}</p>
                  <p className="mt-1 text-xs text-[#999187]">{visit.date}</p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold capitalize ${visit.status === "approved" ? "bg-[#ece7da] text-[#6f592e]" : visit.status === "rejected" ? "bg-[#f2e7e2] text-[#855a4b]" : "bg-[#f6eddc] text-[#8c6424]"}`}>{visit.status}</span>
              </div>
              {visit.status === "pending" && (
                <div className="mt-4 flex gap-2 border-t border-[#eee9e0] pt-4">
                  <button onClick={() => setVisits((current) => current.map((item) => item.id === visit.id ? { ...item, status: "approved" } : item))} className="rounded-full bg-[#302e2a] px-4 py-2 text-xs font-bold text-white">Approve entry</button>
                  <button onClick={() => setVisits((current) => current.map((item) => item.id === visit.id ? { ...item, status: "rejected" } : item))} className="rounded-full border border-[#ded7cc] px-4 py-2 text-xs font-bold">Reject</button>
                </div>
              )}
            </Panel>
          ))}
        </div>
        <Panel className="h-fit">
          <div className="flex items-center justify-between"><div><Label>Documents</Label><h2 className="mt-1 font-bold">Report photos</h2></div><span className="text-xs text-[#898279]">{reports.length}/5</span></div>
          {reports.length > 0 && <div className="mt-4 space-y-2">{reports.map((name) => <div key={name} className="flex items-center gap-2 rounded-xl bg-[#f8f5ef] p-3 text-xs"><AppIcon name="file" className="h-4 w-4 text-[#9b7028]" /><span className="truncate">{name}</span></div>)}</div>}
          <label className={`mt-4 flex cursor-pointer flex-col items-center rounded-xl border border-dashed border-[#cfc4b4] p-6 text-center ${reports.length >= 5 ? "pointer-events-none opacity-50" : ""}`}>
            <AppIcon name="upload" className="h-6 w-6 text-[#9b7028]" />
            <span className="mt-2 text-sm font-semibold">Upload report images</span>
            <span className="mt-1 text-xs text-[#898279]">Up to five files</span>
            <input type="file" multiple accept="image/*" className="hidden" onChange={(event) => setReports((current) => [...current, ...Array.from(event.target.files ?? []).map((file) => file.name)].slice(0, 5))} />
          </label>
        </Panel>
      </div>
    </div>
  );

  const renderCare = () => (
    <div className="space-y-5">
      <div><Label>Nearby care · Pune</Label><h1 className="mt-2 font-serif text-4xl text-[#2b2a26]">Hospitals and appointments</h1><p className="mt-2 text-sm text-[#777168]">Distance is illustrative and based on the prototype location.</p></div>
      {booked && <div className="flex items-center gap-3 rounded-2xl border border-[#d7c49e] bg-[#faf5ea] p-4 text-sm text-[#5f4a25]"><span className="grid h-8 w-8 place-items-center rounded-full bg-[#a47628] text-white"><AppIcon name="check" className="h-4 w-4" /></span> Appointment request sent to {booked}. Reference APT-260214.</div>}
      <div className="grid gap-3 lg:grid-cols-2">
        {hospitals.map((hospital) => (
          <Panel key={hospital.id}>
            <div className="flex items-start justify-between gap-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#f1e7d6] text-[#9b7028]"><AppIcon name="hospital" /></span>
              <div className="min-w-0 flex-1"><h2 className="font-bold">{hospital.name}</h2><p className="mt-1 text-xs text-[#898279]">{hospital.distance} · {hospital.phone}</p></div>
              <button onClick={() => setBooking(hospital.id)} className="rounded-full bg-[#302e2a] px-4 py-2 text-xs font-bold text-white">Book</button>
            </div>
            {booking === hospital.id && (
              <div className="mt-4 grid gap-2 border-t border-[#eee9e0] pt-4 sm:grid-cols-2">
                <input type="date" className="rounded-xl border border-[#ded7cc] px-3 py-2 text-sm" />
                <input type="time" className="rounded-xl border border-[#ded7cc] px-3 py-2 text-sm" />
                <input placeholder="Reason for visit" className="rounded-xl border border-[#ded7cc] px-3 py-2 text-sm sm:col-span-2" />
                <button onClick={() => { setBooked(hospital.name); setBooking(null); }} className="rounded-xl bg-[#c69a4b] px-4 py-2.5 text-sm font-bold text-[#302e2a] sm:col-span-2">Request appointment</button>
              </div>
            )}
          </Panel>
        ))}
      </div>
    </div>
  );

  const renderTravel = () => {
    const ready = origin.trim() && travelDate;
    const city = destination.split(",").pop()?.trim() ?? destination;
    const query = encodeURIComponent;
    return (
      <div className="space-y-5">
        <div><Label>Medical travel planner</Label><h1 className="mt-2 font-serif text-4xl text-[#2b2a26]">Build your trip</h1><p className="mt-2 text-sm text-[#777168]">Stay guidance is indicative. Confirm when it is safe to travel with the treating clinician.</p></div>
        <div className="grid gap-5 lg:grid-cols-[.9fr_1.1fr]">
          <Panel>
            <div className="space-y-3">
              <label className="block text-xs font-semibold text-[#6f6960]">Procedure<select value={procedure} onChange={(event) => { setProcedure(event.target.value); setTripReady(false); }} className="mt-1.5 w-full rounded-xl border border-[#ded7cc] bg-white px-3 py-3 text-sm">{Object.keys(stays).map((item) => <option key={item}>{item}</option>)}</select></label>
              <label className="block text-xs font-semibold text-[#6f6960]">Travelling from<input value={origin} onChange={(event) => { setOrigin(event.target.value); setTripReady(false); }} placeholder="City or airport" className="mt-1.5 w-full rounded-xl border border-[#ded7cc] px-3 py-3 text-sm" /></label>
              <label className="block text-xs font-semibold text-[#6f6960]">Hospital destination<select value={destination} onChange={(event) => { setDestination(event.target.value); setTripReady(false); }} className="mt-1.5 w-full rounded-xl border border-[#ded7cc] bg-white px-3 py-3 text-sm">{destinations.map((item) => <option key={item}>{item}</option>)}</select></label>
              <label className="block text-xs font-semibold text-[#6f6960]">Planned arrival<input type="date" value={travelDate} onChange={(event) => { setTravelDate(event.target.value); setTripReady(false); }} className="mt-1.5 w-full rounded-xl border border-[#ded7cc] px-3 py-3 text-sm" /></label>
              <button disabled={!ready} onClick={() => setTripReady(true)} className="w-full rounded-xl bg-[#302e2a] py-3 text-sm font-bold text-white disabled:opacity-35">Build travel options</button>
            </div>
          </Panel>
          <Panel className="flex min-h-[360px] flex-col justify-center">
            {!tripReady ? (
              <div className="text-center"><span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#f1e7d6] text-[#9b7028]"><AppIcon name="plane" /></span><h2 className="mt-4 font-bold">Your travel options will appear here</h2><p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#898279]">Enter your origin and arrival date to estimate the stay and prepare flight and accommodation searches.</p></div>
            ) : (
              <div>
                <Label>Suggested minimum stay</Label>
                <p className="mt-2 font-serif text-5xl text-[#9b7028]">{stays[procedure]} <span className="text-2xl">days</span></p>
                <p className="mt-3 text-sm leading-6 text-[#777168]">For {procedure.toLowerCase()} near {destination}. Your provider may recommend a longer recovery period.</p>
                <div className="mt-6 space-y-2">
                  <a target="_blank" rel="noreferrer" href={`https://www.google.com/travel/flights?q=${query(`Flights from ${origin} to ${city} on ${travelDate}`)}`} className="flex items-center justify-between rounded-xl bg-[#302e2a] px-4 py-3 text-sm font-bold text-white">Search flights <AppIcon name="arrow" className="h-4 w-4" /></a>
                  <a target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/${query(`hotels near ${destination}`)}`} className="flex items-center justify-between rounded-xl border border-[#ded7cc] px-4 py-3 text-sm font-bold">Hotels near hospital <AppIcon name="arrow" className="h-4 w-4" /></a>
                </div>
                <p className="mt-4 text-xs leading-5 text-[#898279]">Always ask the treating clinician when post-procedure travel is safe.</p>
              </div>
            )}
          </Panel>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#f5f2ec] text-[#292824]">
      <header className="sticky top-0 z-40 border-b border-[#e2dbd0] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-[70px] max-w-[1380px] items-center justify-between px-5 lg:px-8">
          <button onClick={onExit} className="flex items-center gap-2.5" aria-label="Return to MediGo website">
            <span className="grid h-9 w-9 place-items-center rounded-[10px] bg-[#a47628] text-white"><AppIcon name="plus" className="h-4 w-4" /></span>
            <span className="text-xl font-bold tracking-[-0.04em]">MediGo</span>
            <span className="hidden border-l border-[#ded7cc] pl-3 text-xs font-medium text-[#777168] sm:block">Patient workspace</span>
          </button>
          <div className="flex items-center gap-3">
            <span className="hidden text-right sm:block"><span className="block text-xs font-bold">{patient.name}</span><span className="block text-[10px] text-[#8b857c]">{profile ? patient.email : "ID 4821 9035 7716"}</span></span>
            <span className="grid h-9 w-9 place-items-center rounded-full bg-[#302e2a] text-xs font-bold text-white">{patient.name.split(" ").map((part) => part[0]).slice(0, 2).join("")}</span>
            <button onClick={onExit} className="hidden rounded-full border border-[#ded7cc] px-3 py-2 text-xs font-bold sm:block">Back to site</button>
          </div>
        </div>
      </header>
      <div className="mx-auto flex max-w-[1380px]">
        <aside className="sticky top-[70px] hidden h-[calc(100vh-70px)] w-60 shrink-0 border-r border-[#e2dbd0] bg-white p-4 md:block">
          <nav className="space-y-1">
            {nav.map((item) => (
              <button key={item.id} onClick={() => go(item.id)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition ${tab === item.id ? "bg-[#f1e7d6] text-[#806024]" : "text-[#68635b] hover:bg-[#f8f5ef]"}`}>
                <AppIcon name={item.icon} className="h-[18px] w-[18px]" />{item.label}
              </button>
            ))}
          </nav>
          <div className="absolute inset-x-4 bottom-5 rounded-xl bg-[#302e2a] p-4 text-white">
            <AppIcon name="shield" className="h-5 w-5 text-[#d6b36f]" />
            <p className="mt-3 text-xs font-bold">You control your data</p>
            <p className="mt-1 text-[11px] leading-4 text-white/50">Records are shared only with your explicit consent.</p>
          </div>
        </aside>
        <main className="min-w-0 flex-1 px-5 pb-28 pt-8 lg:px-10 lg:pt-10">
          <div className="mx-auto max-w-[1050px]">
            {tab === "overview" && renderOverview()}
            {tab === "passport" && renderPassport()}
            {tab === "records" && renderRecords()}
            {tab === "care" && renderCare()}
            {tab === "travel" && renderTravel()}
          </div>
        </main>
      </div>
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-[#e2dbd0] bg-white px-2 pb-[max(8px,env(safe-area-inset-bottom))] pt-2 md:hidden">
        {nav.map((item) => (
          <button key={item.id} onClick={() => go(item.id)} className={`flex flex-col items-center gap-1 py-1 text-[10px] font-semibold ${tab === item.id ? "text-[#9b7028]" : "text-[#8b857c]"}`}>
            <AppIcon name={item.icon} className="h-5 w-5" />{item.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
