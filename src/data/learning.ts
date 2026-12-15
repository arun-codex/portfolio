/** Public learning evidence, curated from the owner's SOC / Blue Team repository.
 * A published study note is not proof that a real incident occurred or a lab was completed.
 */
export const JOURNEY_REPO = "https://github.com/arun-codex/Cybersecurity-Journey";
const notes = `${JOURNEY_REPO}/blob/main`;

export const learningCheckpoint = {
  date: "2026-12-14",
  stage: "Linux fundamentals — Day 8 in progress",
  summary: "Completed the first week of networking review; practising Linux filesystem navigation and introductory OverTheWire Bandit exercises.",
  source: `${notes}/Linux/Day-08-Linux-Fundamentals.md`,
  milestones: [
    { title: "Networking fundamentals", status: "Completed", detail: "Days 1–7: OSI/TCP-IP, subnetting, ports, protocols and weekly assessment.", source: `${notes}/Networking/Day-07-Networking-Labs-and-Weekly-Review.md` },
    { title: "Linux fundamentals", status: "In progress", detail: "Filesystem navigation, introductory permissions and Bandit levels 0–4 documented by the learner.", source: `${notes}/Linux/Day-08-Linux-Fundamentals.md` },
    { title: "Security fundamentals & packet analysis", status: "Planned", detail: "Security concepts, Wireshark and Nmap on the next course track.", source: JOURNEY_REPO },
    { title: "SOC, SIEM & incident response", status: "Planned", detail: "Alert triage, log analysis, detection practice and incident response on the later course track.", source: JOURNEY_REPO },
  ],
} as const;

export const labNotes = [
  {
    id: "linux-auth-log-triage", title: "Linux authentication log triage", date: "2026-12-12", topic: "Linux · SOC", status: "Study note",
    summary: "Investigate suspicious SSH authentication and sudo activity using Linux authentication logs.",
    takeaway: "Correlate failed and successful logins, review account context and examine unusual privileged commands before drawing a conclusion.",
    source: `${notes}/Lab/2026-12-12-Linux-Auth-Log-Brute-Force-Triage.md`,
  },
  {
    id: "dns-tunneling-detection", title: "DNS tunneling detection", date: "2026-12-10", topic: "Networking · Detection", status: "Study note",
    summary: "Explore DNS traffic indicators such as atypical query length, unusual record types and anomalous query volume.",
    takeaway: "Compare suspected indicators with a legitimate traffic baseline; unusual DNS traffic is not proof of exfiltration.",
    source: `${notes}/Lab/2026-12-10-DNS-Tunneling-and-Exfiltration-Detection.md`,
  },
  {
    id: "tcp-handshake-analysis", title: "Wireshark TCP handshake & reset analysis", date: "2026-12-07", topic: "Networking · Wireshark", status: "Study note",
    summary: "Study TCP connection establishment, graceful teardown and reset patterns using packet analysis.",
    takeaway: "Interpret SYN, ACK, FIN and RST within the connection context rather than treating one packet as a confirmed incident.",
    source: `${notes}/Lab/2026-12-07-Wireshark-TCP-Handshake-and-RST-Analysis.md`,
  },
  {
    id: "networking-week-one", title: "Networking week-one review", date: "2026-12-13", topic: "Networking · Assessment", status: "Completed review",
    summary: "Revisited OSI layers, subnetting, gateways, ARP, DHCP, DNS and TCP/UDP through active recall.",
    takeaway: "Recorded mistakes and corrected concepts during the final learning assessment; ongoing practice is still important.",
    source: `${notes}/Networking/Day-07-Networking-Labs-and-Weekly-Review.md`,
  },
] as const;

export const publicRoutes = [
  { path: "/", title: "Home" },
  { path: "/projects", title: "Projects" },
  { path: "/labs", title: "Labs" },
  { path: "/journey", title: "Journey" },
] as const;
