'use client'

import { useCallback, useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Brand, InstallButton, ThemeToggle } from './kit';
import {
  addReportImage,
  bookAppointment,
  buildTravelLinks,
  getAppointmentsForPatient,
  getNearbyHospitals,
  getNotifications,
  getPatient,
  getQrPayload,
  getRescheduleOptions,
  markNotificationsRead,
  PROCEDURES,
  rescheduleAppointment,
  updatePatient,
} from "../../lib/api";

type Tab = "overview" | "passport" | "records" | "care" | "travel";

export type PatientProfile = {
  name: string
  email?: string
  bloodGroup: string
  allergies: string[]
  conditions: string[]
  medications: string[]
  healthId?: string
  recoveryCode?: string
}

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
  // Tailwind v3 cannot reliably let a later bg-[...] override bg-white, so add the default only when not overridden.
  const bg = /(^|\s)bg-/.test(className) ? "" : "bg-white";
  const border = /(^|\s)border-\[/.test(className) ? "" : "border-[#e5ded3]";
  return <div className={`rounded-2xl border ${border} ${bg} p-5 shadow-[0_8px_30px_rgba(55,49,39,0.05)] ${className}`}>{children}</div>;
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
  const [rec, setRec] = useState<any>(null);
  const [loadError, setLoadError] = useState("");
  const [tab, setTab] = useState<Tab>("overview");
  const [shareFields, setShareFields] = useState(["Name", "Blood group", "Allergies"]);
  const [shareOpen, setShareOpen] = useState(false);
  const [consent, setConsent] = useState(false);
  const [expiry, setExpiry] = useState("24 hours");
  const [shareQr, setShareQr] = useState("");
  const [shareError, setShareError] = useState("");
  const [cardQr, setCardQr] = useState("");
  const [notice, setNotice] = useState("");
  const [hospitals, setHospitals] = useState<any[]>([]);
  const [hospitalError, setHospitalError] = useState("");
  const [appts, setAppts] = useState<any[]>([]);
  const [notifs, setNotifs] = useState<any[]>([]);
  const [booking, setBooking] = useState<string | null>(null);
  const [slot, setSlot] = useState({ date: "", time: "", reason: "" });
  const [booked, setBooked] = useState<any>(null);
  const [careError, setCareError] = useState("");
  const [picking, setPicking] = useState<string | null>(null);
  const [options, setOptions] = useState<any[] | null>(null);
  const [procedure, setProcedure] = useState(PROCEDURES[0]);
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState(destinations[0]);
  const [travelDate, setTravelDate] = useState("");
  const [tripReady, setTripReady] = useState(false);

  const errText = (reason: unknown) => (reason instanceof Error ? reason.message : "Something went wrong.");

  const load = useCallback(async () => {
    try {
      const p = await getPatient(profile?.healthId);
      setRec(p);
      const [a, n] = await Promise.all([getAppointmentsForPatient(p.id), getNotifications(p.id)]);
      setAppts(a);
      setNotifs(n);
      setLoadError("");
    } catch (reason) {
      setLoadError(errText(reason));
    }
  }, [profile?.healthId]);

  useEffect(() => {
    load();
    const timer = setInterval(load, 6000);
    return () => clearInterval(timer);
  }, [load]);

  useEffect(() => {
    let alive = true;
    const run = async (position?: { lat: number; lng: number }) => {
      try {
        const list = await getNearbyHospitals(position);
        if (alive) setHospitals(list);
      } catch (reason) {
        if (alive) setHospitalError(errText(reason));
      }
    };
    if (typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => run({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => run(),
        { timeout: 5000 },
      );
    } else {
      run();
    }
    return () => {
      alive = false;
    };
  }, []);

  const fieldKey: Record<string, string> = {
    Name: "name",
    "Blood group": "bloodGroup",
    Allergies: "allergies",
    Conditions: "conditions",
    Medications: "medications",
    "Emergency contact": "emergencyContact",
    "Visit history": "visits",
  };
  const expiryHours: Record<string, number> = { "1 hour": 1, "24 hours": 24, "7 days": 168 };

  const cardKey = JSON.stringify([rec?.id, rec?.name, rec?.bloodGroup, rec?.allergies, rec?.conditions, rec?.medications, rec?.emergencyContact]);
  useEffect(() => {
    if (!rec?.id || rec.bloodGroup === undefined) return;
    getQrPayload(rec.id, {
      fields: ["name", "bloodGroup", "allergies", "conditions", "medications", "emergencyContact"],
      expiryHours: 24 * 365,
    })
      .then(setCardQr)
      .catch(() => setCardQr(""));
  }, [cardKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const createShare = async () => {
    setShareError("");
    setShareQr("");
    try {
      setShareQr(
        await getQrPayload(rec.id, {
          fields: shareFields.map((field) => fieldKey[field]),
          expiryHours: expiryHours[expiry],
        }),
      );
    } catch (reason) {
      setShareError(errText(reason));
    }
  };

  const decide = async (visitId: string, status: string) => {
    setNotice("");
    try {
      await updatePatient(rec.id, {
        visits: rec.visits.map((item: any) => (item.id === visitId ? { ...item, status } : item)),
      });
      await load();
    } catch (reason) {
      setNotice(errText(reason));
    }
  };

  const upload = async (files: File[]) => {
    setNotice("");
    for (const file of files) {
      try {
        await addReportImage(rec.id, file);
      } catch (reason) {
        setNotice(errText(reason));
        break;
      }
    }
    await load();
  };

  const book = async (hospital: any) => {
    setCareError("");
    try {
      const appointment = await bookAppointment({
        patientId: rec.id,
        hospitalId: hospital.id,
        date: slot.date,
        time: slot.time,
        reason: slot.reason,
      });
      setBooked(appointment);
      setBooking(null);
      setSlot({ date: "", time: "", reason: "" });
      await load();
    } catch (reason) {
      setCareError(errText(reason));
    }
  };

  const openPicker = async (appointment: any) => {
    setCareError("");
    setPicking(appointment.id);
    setOptions(null);
    try {
      setOptions(await getRescheduleOptions(appointment.id));
    } catch (reason) {
      setCareError(errText(reason));
      setPicking(null);
    }
  };

  const pickSlot = async (appointment: any, option: any) => {
    try {
      await rescheduleAppointment(appointment.id, option);
      setPicking(null);
      await load();
    } catch (reason) {
      setCareError(errText(reason));
      setPicking(null);
      await load();
    }
  };

  const go = (next: Tab) => {
    setTab(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (!rec) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#f5f2ec] p-6 text-center text-[#292824]">
        <div>
          <p className="font-serif text-2xl">{loadError || "Opening your secure record…"}</p>
          {loadError && (
            <button onClick={onExit} className="mt-4 rounded-full border border-[#ded7cc] px-4 py-2 text-xs font-bold">
              Back to site
            </button>
          )}
        </div>
      </div>
    );
  }

  const ec = rec.emergencyContact;
  const list = (items?: string[]) => (items && items.length ? items : ["None reported"]);
  const patient = {
    id: rec.id as string,
    name: (rec.name as string) || "Patient",
    email: rec.email as string | undefined,
    dob: rec.dob
      ? new Date(rec.dob + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })
      : "Not provided",
    bloodGroup: (rec.bloodGroup as string) || "Unknown",
    allergies: list(rec.allergies),
    conditions: list(rec.conditions),
    medications: list(rec.medications),
    emergencyContact: ec?.name
      ? `${ec.name}${ec.relation ? " · " + ec.relation : ""}${ec.phone ? " · " + ec.phone : ""}`
      : "Not added",
  };
  const shownId = patient.id.replace(/(\d{4})(?=\d)/g, "$1 ");
  const visits: any[] = rec.visits ?? [];
  const reports: any[] = rec.reports ?? [];
  const pendingCount = visits.filter((item) => item.status === "pending").length;
  const liveAppts = appts.filter((item) => item.status !== "rescheduled");
  const replacedAppts = appts.filter((item) => item.status === "rescheduled");
  const nextAppt = liveAppts[0];
  const unread = notifs.filter((item) => !item.read);
  const steps: [string, boolean][] = [
    ["Health profile", true],
    ["Provider shortlist", liveAppts.length > 0],
    ["Clinical review", visits.some((item) => item.status === "approved")],
    ["Travel confirmed", tripReady],
  ];
  const recoveryBanner = profile?.recoveryCode ? (
    <Panel className="border-[#d7c49e] bg-[#faf5ea]">
      <Label>Save this now</Label>
      <h2 className="mt-1 text-lg font-bold">Your recovery code</h2>
      <p className="mt-3 select-all break-all rounded-xl bg-white p-4 text-center font-mono text-2xl font-bold tracking-widest text-[#806024]">{profile.recoveryCode}</p>
      <p className="mt-3 text-xs leading-5 text-[#777168]">
        You need your Health ID and this code to restore your record on a new device. It is shown once and we cannot recover it.
      </p>
    </Panel>
  ) : null;

  const renderOverview = () => (
    <div className="space-y-5">
      {recoveryBanner}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <Label>Patient workspace</Label>
          <h1 className="mt-2 font-serif text-3xl text-[#2b2a26] sm:text-4xl">Good morning, {patient.name.split(" ")[0]}.</h1>
          <p className="mt-1 text-sm text-[#777168]">Here is what is happening with your care journey.</p>
        </div>
        <span className="w-fit rounded-full bg-[#f1e7d6] px-3 py-1.5 text-xs font-semibold text-[#806024]">{rec.demo ? "Demo patient · synthetic data" : "Record encrypted on this device"}</span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.2fr_.8fr]">
        <Panel className="relative overflow-hidden bg-[#302e2a] text-white">
          <div className="absolute -right-12 -top-12 h-44 w-44 rounded-full border-[30px] border-white/[0.04]" />
          <Label>Next appointment</Label>
          <div className="relative mt-5 flex items-center gap-4">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[#cfa657] text-[#302e2a]"><AppIcon name="calendar" /></span>
            <div>
              <h2 className="text-lg font-bold">{nextAppt ? nextAppt.reason || "Appointment" : "No appointment yet"}</h2>
              <p className="mt-1 text-sm text-white/60">{nextAppt ? `${nextAppt.date} · ${nextAppt.time}` : "Book one from Find care"}</p>
              <p className="text-sm text-white/60">{nextAppt ? `${nextAppt.hospitalName}${nextAppt.doctorName ? " · " + nextAppt.doctorName : ""}` : ""}</p>
              {nextAppt?.status === "doctor_unavailable" && <p className="mt-1 text-xs font-bold text-[#f2b8a6]">Doctor unavailable. Open Find care to pick a new slot.</p>}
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
          <p className="mt-5 font-mono text-xl tracking-[0.12em] text-[#393731]">{shownId}</p>
          <p className="mt-2 text-sm text-[#777168]">Emergency information is ready to share with your consent.</p>
          <button onClick={() => go("passport")} className="mt-5 rounded-full border border-[#d8c9ae] px-4 py-2 text-xs font-bold text-[#806024]">Open health card</button>
        </Panel>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          ["Records", String(visits.length), `${pendingCount} ${pendingCount === 1 ? "entry needs" : "entries need"} approval`, "records", "file"],
          ["Nearby care", String(hospitals.length), "Hospitals near you", "care", "hospital"],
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
          <span className="text-sm font-bold text-[#9b7028]">{steps.filter((step) => step[1]).length} of 4 complete</span>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-4">
          {steps.map(([item, done], index) => (
            <div key={item} className={`rounded-xl border p-3 ${done ? "border-[#d7c49e] bg-[#faf5ea]" : "border-[#e8e3db] bg-[#fbfaf8]"}`}>
              <span className={`grid h-6 w-6 place-items-center rounded-full text-xs font-bold ${done ? "bg-[#a47628] text-white" : "border border-[#cec7bc] text-[#8c857a]"}`}>
                {done ? <AppIcon name="check" className="h-3.5 w-3.5" /> : index + 1}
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
        {recoveryBanner}
        <div><Label>Patient-owned identity</Label><h1 className="mt-2 font-serif text-4xl text-[#2b2a26]">Health ID</h1></div>
        <div className="grid gap-5 lg:grid-cols-[.85fr_1.15fr]">
          <Panel className="overflow-hidden bg-gradient-to-br from-[#393631] to-[#1f1e1b] text-white">
            <div className="flex items-start justify-between">
              <div><p className="text-xs uppercase tracking-[0.2em] text-white/50">MediGo Health ID</p><h2 className="mt-2 text-2xl font-bold">{patient.name}</h2></div>
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#cfa657] text-[#302e2a]"><AppIcon name="plus" /></span>
            </div>
            <p className="mt-6 font-mono text-xl tracking-[0.14em]">{shownId}</p>
            <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
              <div><p className="text-xs text-white/45">Blood group</p><p className="mt-1 font-bold text-[#e2bb6b]">{patient.bloodGroup}</p></div>
              <div><p className="text-xs text-white/45">Date of birth</p><p className="mt-1">{patient.dob}</p></div>
            </div>
            <div className="qr-wrap mt-6 flex justify-center rounded-xl bg-white p-4">
              {cardQr ? <QRCodeSVG value={cardQr} size={170} fgColor="#2b2a26" /> : <div className="grid h-[170px] w-[170px] place-items-center text-xs text-[#898279]">Preparing QR…</div>}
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
                <button disabled={!shareFields.length} onClick={() => { setConsent(false); setShareOpen(true); createShare(); }} className="rounded-xl bg-[#302e2a] px-4 text-sm font-bold text-white disabled:opacity-40">Create share QR</button>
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
              {shareError && <p className="mt-3 rounded-xl bg-[#f5e7e2] p-3 text-xs text-[#855a4b]">{shareError}</p>}
              {consent && shareQr && <div className="qr-wrap mx-auto mt-4 w-fit rounded-xl border border-[#e5ded3] bg-white p-3"><QRCodeSVG value={shareQr} size={170} /></div>}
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
      {notice && <p className="rounded-xl bg-[#f5e7e2] p-3 text-sm text-[#855a4b]">{notice}</p>}
      <div className="grid gap-5 lg:grid-cols-[1.2fr_.8fr]">
        <div className="space-y-3">
          {!visits.length && <Panel><p className="text-sm text-[#777168]">No visit entries yet. When a hospital adds one after scanning your QR, it appears here for your approval.</p></Panel>}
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
                  <button onClick={() => decide(visit.id, "approved")} className="rounded-full bg-[#302e2a] px-4 py-2 text-xs font-bold text-white">Approve entry</button>
                  <button onClick={() => decide(visit.id, "rejected")} className="rounded-full border border-[#ded7cc] px-4 py-2 text-xs font-bold">Reject</button>
                </div>
              )}
            </Panel>
          ))}
        </div>
        <Panel className="h-fit">
          <div className="flex items-center justify-between"><div><Label>Documents</Label><h2 className="mt-1 font-bold">Report photos</h2></div><span className="text-xs text-[#898279]">{reports.length}/5</span></div>
          {reports.length > 0 && <div className="mt-4 space-y-2">{reports.map((report) => <div key={report.id} className="flex items-center gap-2 rounded-xl bg-[#f8f5ef] p-3 text-xs"><img src={report.url} alt={report.name} className="h-10 w-10 rounded-lg object-cover" /><span className="truncate">{report.name}</span></div>)}</div>}
          <label className={`mt-4 flex cursor-pointer flex-col items-center rounded-xl border border-dashed border-[#cfc4b4] p-6 text-center ${reports.length >= 5 ? "pointer-events-none opacity-50" : ""}`}>
            <AppIcon name="upload" className="h-6 w-6 text-[#9b7028]" />
            <span className="mt-2 text-sm font-semibold">Upload report images</span>
            <span className="mt-1 text-xs text-[#898279]">Up to five files</span>
            <input type="file" multiple accept="image/*" className="hidden" onChange={(event) => { upload(Array.from(event.target.files ?? [])); event.target.value = ""; }} />
          </label>
        </Panel>
      </div>
    </div>
  );

  const renderCare = () => (
    <div className="space-y-5">
      <div><Label>Nearby care</Label><h1 className="mt-2 font-serif text-4xl text-[#2b2a26]">Hospitals and appointments</h1><p className="mt-2 text-sm text-[#777168]">Hospitals near your location. If location is blocked, results are for Pune.</p></div>
      {careError && <p className="rounded-xl bg-[#f5e7e2] p-3 text-sm text-[#855a4b]">{careError}</p>}
      {booked && <div className="flex items-center gap-3 rounded-2xl border border-[#d7c49e] bg-[#faf5ea] p-4 text-sm text-[#5f4a25]"><span className="grid h-8 w-8 place-items-center rounded-full bg-[#a47628] text-white"><AppIcon name="check" className="h-4 w-4" /></span> Appointment booked at {booked.hospitalName}{booked.doctorName ? ` with ${booked.doctorName}` : ""}. Reference {booked.ref}.</div>}
      {!!notifs.length && (
        <Panel>
          <div className="flex items-center justify-between">
            <Label>Notifications{unread.length > 0 ? ` · ${unread.length} new` : ""}</Label>
            {unread.length > 0 && <button onClick={async () => { await markNotificationsRead(rec.id); load(); }} className="text-xs font-bold text-[#806024]">Mark read</button>}
          </div>
          <div className="mt-3 space-y-2">
            {notifs.slice(0, 5).map((item) => (
              <p key={item.id} className={`rounded-xl p-3 text-xs leading-5 ${item.type === "doctor_unavailable" ? "bg-[#f5e7e2] text-[#855a4b]" : "bg-[#f8f5ef] text-[#5f4a25]"} ${item.read ? "opacity-60" : ""}`}>{item.message}</p>
            ))}
          </div>
        </Panel>
      )}
      {!!liveAppts.length && (
        <div className="space-y-3">
          <Label>Your appointments</Label>
          {liveAppts.map((appointment) => (
            <Panel key={appointment.id} className={appointment.status === "doctor_unavailable" ? "border-[#e0b8aa] bg-[#fbf3ef]" : ""}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-bold text-[#393731]">{appointment.hospitalName}</p>
                  <p className="mt-1 text-sm text-[#777168]">{appointment.doctorName || "Doctor to be assigned"}{appointment.specialty ? ` · ${appointment.specialty}` : ""}</p>
                  <p className="mt-1 text-xs text-[#999187]">{appointment.date} at {appointment.time} · {appointment.ref}</p>
                </div>
                <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ${appointment.status === "doctor_unavailable" ? "bg-[#f2e7e2] text-[#855a4b]" : "bg-[#f6eddc] text-[#8c6424]"}`}>{appointment.status === "doctor_unavailable" ? "Doctor unavailable" : appointment.status === "confirmed" ? "Confirmed" : "Booked"}</span>
              </div>
              {appointment.status === "doctor_unavailable" && (
                <div className="mt-4 border-t border-[#eadbd3] pt-4">
                  <p className="text-sm text-[#855a4b]">Your doctor is unavailable. Choose another doctor or slot.</p>
                  {picking === appointment.id ? (
                    options === null ? <p className="mt-3 text-sm text-[#777168]">Finding free slots…</p>
                    : !options.length ? <p className="mt-3 text-sm text-[#855a4b]">No other doctor or slot is free in the next 3 days. Contact the hospital.</p>
                    : <div className="mt-3 space-y-3">
                        {Object.values(options.reduce((groups: Record<string, any[]>, option: any) => ((groups[option.doctorId] ||= []).push(option), groups), {})).map((group) => (
                          <div key={group[0].doctorId}>
                            <p className="text-sm font-semibold">{group[0].doctorName} <span className="font-normal text-[#898279]">· {group[0].specialty}</span></p>
                            <div className="mt-1.5 flex flex-wrap gap-2">
                              {group.slice(0, 8).map((option) => (
                                <button key={option.date + option.time} onClick={() => pickSlot(appointment, option)} className="rounded-full border border-[#ded7cc] bg-white px-3 py-1.5 text-xs font-bold">{option.date} {option.time}</button>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                  ) : (
                    <button onClick={() => openPicker(appointment)} className="mt-3 rounded-full bg-[#302e2a] px-4 py-2 text-xs font-bold text-white">Choose new slot</button>
                  )}
                </div>
              )}
            </Panel>
          ))}
          {!!replacedAppts.length && (
            <Panel><p className="text-xs font-bold text-[#898279]">Replaced bookings (no longer active)</p>{replacedAppts.map((appointment) => <p key={appointment.id} className="mt-1 text-xs text-[#898279] line-through">{appointment.doctorName} · {appointment.date} {appointment.time} · {appointment.ref}</p>)}</Panel>
          )}
        </div>
      )}
      <Label>Find a hospital</Label>
      {hospitalError && <p className="rounded-xl bg-[#f5e7e2] p-3 text-sm text-[#855a4b]">{hospitalError}</p>}
      {!hospitals.length && !hospitalError && <Panel><p className="text-sm text-[#777168]">Looking for hospitals near you…</p></Panel>}
      <div className="grid gap-3 lg:grid-cols-2">
        {hospitals.map((hospital) => (
          <Panel key={hospital.id}>
            <div className="flex items-start justify-between gap-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#f1e7d6] text-[#9b7028]"><AppIcon name="hospital" /></span>
              <div className="min-w-0 flex-1"><h2 className="font-bold">{hospital.name}</h2><p className="mt-1 text-xs text-[#898279]">{hospital.distanceKm != null ? `${hospital.distanceKm.toFixed(1)} km` : ""}{hospital.phone ? ` · ${hospital.phone}` : ""}</p></div>
              <button onClick={() => { setCareError(""); setBooking(hospital.id); }} className="rounded-full bg-[#302e2a] px-4 py-2 text-xs font-bold text-white">Book</button>
            </div>
            {booking === hospital.id && (
              <div className="mt-4 grid gap-2 border-t border-[#eee9e0] pt-4 sm:grid-cols-2">
                <input type="date" value={slot.date} onChange={(event) => setSlot({ ...slot, date: event.target.value })} className="rounded-xl border border-[#ded7cc] px-3 py-2 text-sm" />
                <input type="time" value={slot.time} onChange={(event) => setSlot({ ...slot, time: event.target.value })} className="rounded-xl border border-[#ded7cc] px-3 py-2 text-sm" />
                <input placeholder="Reason for visit" value={slot.reason} onChange={(event) => setSlot({ ...slot, reason: event.target.value })} className="rounded-xl border border-[#ded7cc] px-3 py-2 text-sm sm:col-span-2" />
                <button disabled={!slot.date || !slot.time} onClick={() => book(hospital)} className="rounded-xl bg-[#c69a4b] px-4 py-2.5 text-sm font-bold text-[#302e2a] disabled:opacity-40 sm:col-span-2">Request appointment</button>
              </div>
            )}
          </Panel>
        ))}
      </div>
    </div>
  );

  const renderTravel = () => {
    const ready = origin.trim() && travelDate;
    const trip = tripReady && ready
      ? buildTravelLinks({ procedure, origin, destination, date: travelDate, hospitalName: destination.split(",")[0].trim() })
      : null;
    return (
      <div className="space-y-5">
        <div><Label>Medical travel planner</Label><h1 className="mt-2 font-serif text-4xl text-[#2b2a26]">Build your trip</h1><p className="mt-2 text-sm text-[#777168]">Stay guidance is indicative. Confirm when it is safe to travel with the treating clinician.</p></div>
        <div className="grid gap-5 lg:grid-cols-[.9fr_1.1fr]">
          <Panel>
            <div className="space-y-3">
              <label className="block text-xs font-semibold text-[#6f6960]">Procedure<select value={procedure} onChange={(event) => { setProcedure(event.target.value); setTripReady(false); }} className="mt-1.5 w-full rounded-xl border border-[#ded7cc] bg-white px-3 py-3 text-sm">{PROCEDURES.map((item: string) => <option key={item}>{item}</option>)}</select></label>
              <label className="block text-xs font-semibold text-[#6f6960]">Travelling from<input value={origin} onChange={(event) => { setOrigin(event.target.value); setTripReady(false); }} placeholder="City or airport" className="mt-1.5 w-full rounded-xl border border-[#ded7cc] px-3 py-3 text-sm" /></label>
              <label className="block text-xs font-semibold text-[#6f6960]">Hospital destination<select value={destination} onChange={(event) => { setDestination(event.target.value); setTripReady(false); }} className="mt-1.5 w-full rounded-xl border border-[#ded7cc] bg-white px-3 py-3 text-sm">{destinations.map((item) => <option key={item}>{item}</option>)}</select></label>
              <label className="block text-xs font-semibold text-[#6f6960]">Planned arrival<input type="date" value={travelDate} onChange={(event) => { setTravelDate(event.target.value); setTripReady(false); }} className="mt-1.5 w-full rounded-xl border border-[#ded7cc] px-3 py-3 text-sm" /></label>
              <button disabled={!ready} onClick={() => setTripReady(true)} className="w-full rounded-xl bg-[#302e2a] py-3 text-sm font-bold text-white disabled:opacity-35">Build travel options</button>
            </div>
          </Panel>
          <Panel className="flex min-h-[360px] flex-col justify-center">
            {!trip ? (
              <div className="text-center"><span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#f1e7d6] text-[#9b7028]"><AppIcon name="plane" /></span><h2 className="mt-4 font-bold">Your travel options will appear here</h2><p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#898279]">Enter your origin and arrival date to estimate the stay and prepare flight and accommodation searches.</p></div>
            ) : (
              <div>
                <Label>Suggested minimum stay</Label>
                <p className="mt-2 font-serif text-5xl text-[#9b7028]">{trip?.stayDays} <span className="text-2xl">days</span></p>
                <p className="mt-3 text-sm leading-6 text-[#777168]">For {procedure.toLowerCase()} near {destination}. Your provider may recommend a longer recovery period.</p>
                <div className="mt-6 space-y-2">
                  <a target="_blank" rel="noreferrer" href={trip.flights} className="flex items-center justify-between rounded-xl bg-[#302e2a] px-4 py-3 text-sm font-bold text-white">Search flights <AppIcon name="arrow" className="h-4 w-4" /></a>
                  <a target="_blank" rel="noreferrer" href={trip.hotels} className="flex items-center justify-between rounded-xl border border-[#ded7cc] px-4 py-3 text-sm font-bold">Hotels near hospital <AppIcon name="arrow" className="h-4 w-4" /></a>
                  <a target="_blank" rel="noreferrer" href={trip.booking} className="flex items-center justify-between rounded-xl border border-[#ded7cc] px-4 py-3 text-sm font-bold">Stays on Booking.com <AppIcon name="arrow" className="h-4 w-4" /></a>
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
            <Brand size={36} />
            <span className="hidden border-l border-[#ded7cc] pl-3 text-xs font-medium text-[#777168] sm:block">Patient workspace</span>
          </button>
          <div className="flex items-center gap-3">
            <InstallButton />
            <ThemeToggle />
            <span className="hidden text-right sm:block"><span className="block text-xs font-bold">{patient.name}</span><span className="block text-[10px] text-[#8b857c]">{patient.email || "ID " + shownId}</span></span>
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
