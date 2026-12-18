import { personal, brandTagline, socialLinks } from "@/data/personal";
import { projects } from "@/data/projects";

export interface VirtualFile {
  path: string;
  content: string;
  executable?: boolean;
}

export function getPortfolioVirtualFiles(): VirtualFile[] {
  const githubUrl =
    socialLinks.professional.find((s) => s.name === "GitHub")?.url ??
    "https://github.com/arun-codex";

  const files: VirtualFile[] = [
    {
      path: "/home/guest/README.txt",
      content: [
        "==================================================",
        "  ArunX Linux Lab — Browser-Based Linux VM",
        "==================================================",
        `Owner:    ${personal.name}`,
        `Role:     ${personal.headline}`,
        `Website:  ${personal.website}`,
        `GitHub:   ${githubUrl}`,
        "",
        "Directories:",
        "  ~/projects/        - Portfolio project summaries",
        "  ~/certifications/  - Verified credentials",
        "  ~/resume/          - Resume & education details",
        "  ~/cybersecurity/   - Security notes & checklists",
        "  ~/programming/     - Shell & scripting examples",
        "  ~/labs/            - 7 hands-on practice labs",
        "",
        "Try: ls -la, cat about.txt, cd labs && ls",
      ].join("\n"),
    },
    {
      path: "/home/guest/about.txt",
      content: [
        `Name: ${personal.name}`,
        `Headline: ${personal.headline}`,
        `Location: ${personal.location}`,
        `Tagline: ${brandTagline}`,
        "",
        personal.bio,
      ].join("\n"),
    },
    {
      path: "/home/guest/education.txt",
      content: [
        "Degree:     Bachelor of Computer Applications (BCA)",
        "University: Parul University",
        "Focus:      Cybersecurity, Linux, Networking, Secure Development",
      ].join("\n"),
    },
    {
      path: "/home/guest/skills.txt",
      content: [
        "Core Areas:",
        "- Linux Administration (permissions, users/groups, processes, shell)",
        "- Networking (OSI, TCP/IP, DNS, HTTP/HTTPS, TLS, troubleshooting)",
        "- Cybersecurity (CIA triad, AAA, SOC, Blue Team, log analysis)",
        "- Development (TypeScript, React, Next.js, Bash, Python, C)",
      ].join("\n"),
    },
    {
      path: "/home/guest/contact.txt",
      content: [
        `Email:   ${personal.email}`,
        `Website: ${personal.website}`,
        `GitHub:  ${githubUrl}`,
        "X:       @arunx_xyz",
      ].join("\n"),
    },
    {
      path: "/home/guest/certifications/certifications.txt",
      content: [
        "1. Introduction to Cybersecurity — Cisco Networking Academy (2026)",
        "   https://www.credly.com/badges/88f06a0c-96a7-46f7-821c-69edb48a0ba0",
        "2. Introduction to Generative AI — Google",
        "   https://www.skills.google/public_profiles/28c98619-745d-4f60-ac6e-900f1f52afff/badges/21915333",
      ].join("\n"),
    },
    {
      path: "/home/guest/resume/resume.txt",
      content: [
        `${personal.name} — ${personal.headline}`,
        `Full PDF available at: ${personal.website}${personal.resumeUrl}`,
      ].join("\n"),
    },
    // Labs 1 - 7
    {
      path: "/home/guest/labs/lab1_linux_fundamentals.txt",
      content: [
        "LAB 1: LINUX FUNDAMENTALS",
        "Objectives: Directory navigation, file creation, file management.",
        "Commands to practice:",
        "  pwd",
        "  mkdir -p ~/practice/dir1",
        "  touch ~/practice/dir1/notes.txt",
        "  echo 'Hello Linux' > ~/practice/dir1/notes.txt",
        "  cp ~/practice/dir1/notes.txt ~/practice/notes_backup.txt",
        "  cat ~/practice/notes_backup.txt",
      ].join("\n"),
    },
    {
      path: "/home/guest/labs/lab2_permissions.txt",
      content: [
        "LAB 2: LINUX PERMISSIONS",
        "Objectives: File permissions, users/groups, ownership.",
        "Commands to practice:",
        "  id",
        "  touch ~/secret.txt",
        "  chmod 600 ~/secret.txt",
        "  ls -la ~/secret.txt",
      ].join("\n"),
    },
    {
      path: "/home/guest/labs/lab3_bash_scripting.sh",
      executable: true,
      content: [
        "#!/bin/sh",
        "# LAB 3: SHELL SCRIPTING",
        "echo 'Running ArunX Lab 3 script...'",
        "for i in 1 2 3; do",
        "  echo \"Step $i complete\"",
        "done",
      ].join("\n"),
    },
    {
      path: "/home/guest/labs/lab4_auth.log",
      content: [
        "Dec 16 10:01:12 arunx sshd[1021]: Accepted publickey for guest from 192.168.1.10 port 51234",
        "Dec 16 10:03:45 arunx sshd[1044]: Failed password for invalid user admin from 203.0.113.42 port 44112",
        "Dec 16 10:03:48 arunx sshd[1044]: Failed password for invalid user admin from 203.0.113.42 port 44112",
        "Dec 16 10:03:51 arunx sshd[1044]: Failed password for root from 203.0.113.42 port 44112",
        "Dec 16 10:05:02 arunx sudo: guest : TTY=pts/0 ; PWD=/home/guest ; COMMAND=/bin/ls",
        "# Exercise: grep 'Failed password' ~/labs/lab4_auth.log | wc -l",
      ].join("\n"),
    },
    {
      path: "/home/guest/labs/lab5_soc_alerts.txt",
      content: [
        "LAB 5: SOC FUNDAMENTALS (SYNTHETIC ALERTS)",
        "[ALERT-001] Severity: HIGH   | Multiple failed SSH logins from 203.0.113.42",
        "[ALERT-002] Severity: LOW    | Routine cron sync completed",
        "[ALERT-003] Severity: MEDIUM | Unusual outbound DNS query volume from 10.0.0.15",
        "Exercise: grep 'HIGH' ~/labs/lab5_soc_alerts.txt",
      ].join("\n"),
    },
    {
      path: "/home/guest/labs/lab6_processes.txt",
      content: [
        "LAB 6: PROCESS MANAGEMENT",
        "Commands to practice:",
        "  ps",
        "  top -n 1",
        "  sleep 30 &",
        "  ps | grep sleep",
        "  kill <PID>",
      ].join("\n"),
    },
    {
      path: "/home/guest/labs/lab7_programming.txt",
      content: [
        "LAB 7: SHELL & SCRIPTING",
        "Available interpreters and editors in this Buildroot Linux 6.8 image:",
        "  which sh ash lua nano vi tree sudo",
        "Try running: sh ~/programming/hello.sh",
        "Try editing with: nano ~/notes.txt  or  vi ~/notes.txt",
      ].join("\n"),
    },
    {
      path: "/home/guest/cybersecurity/checklist.txt",
      content: [
        "Blue Team / Linux Triage Checklist:",
        "1. whoami && id",
        "2. uname -a && uptime",
        "3. ps",
        "4. free",
        "5. grep -i 'failed' ~/labs/lab4_auth.log",
      ].join("\n"),
    },
    {
      path: "/home/guest/programming/hello.sh",
      executable: true,
      content: [
        "#!/bin/sh",
        "echo 'Hello from ArunX Linux Lab!'",
      ].join("\n"),
    },
  ];

  for (const project of projects) {
    files.push({
      path: `/home/guest/projects/${project.id}.txt`,
      content: [
        `Title:    ${project.title}`,
        `Category: ${project.category}`,
        `Skills:   ${project.skills.join(", ")}`,
        ...(project.github ? [`GitHub:   ${project.github}`] : []),
        ...(project.liveDemo ? [`Live:     ${project.liveDemo}`] : []),
        "",
        project.description,
        "",
        `Learned: ${project.learned}`,
      ].join("\n"),
    });
  }

  return files;
}

/**
 * Generates a POSIX sh script that configures hostname 'arunx', non-root 'guest'
 * user, sudo/nano utilities, populates /home/guest, and drops into an interactive guest shell.
 */
export function buildPortfolioInitScript(): string {
  const files = getPortfolioVirtualFiles();
  const sudoScript = [
    "#!/bin/sh",
    'if [ $# -eq 0 ]; then echo "usage: sudo command..."; exit 1; fi',
    'if [ "$1" = "-i" ] || [ "$1" = "-s" ]; then exec su -s /bin/sh root; fi',
    'exec su -c "$*"',
  ].join("\n") + "\n";

  const toB64 = (s: string) =>
    typeof Buffer !== "undefined"
      ? Buffer.from(s, "utf-8").toString("base64")
      : btoa(unescape(encodeURIComponent(s)));

  const lines: string[] = [
    "hostname arunx",
    "passwd -d root 2>/dev/null || true",
    "mkdir -p /home/guest/projects /home/guest/certifications /home/guest/resume /home/guest/cybersecurity /home/guest/programming /home/guest/labs",
    "adduser -D -h /home/guest -s /bin/sh guest 2>/dev/null || true",
    `echo '${toB64(sudoScript)}' | base64 -d > /usr/bin/sudo && chmod +x /usr/bin/sudo`,
    "ln -sf /usr/bin/joe /usr/bin/nano",
  ];

  for (const file of files) {
    lines.push(`echo '${toB64(file.content)}' | base64 -d > '${file.path}'`);
    if (file.executable) {
      lines.push(`chmod +x '${file.path}'`);
    }
  }

  lines.push("chown -R guest:guest /home/guest");
  lines.push("echo __ARUNX_READY__");
  lines.push(
    'exec su guest -c \'cd /home/guest && ENV=/dev/null HOME=/home/guest TERM=xterm-256color PS1="\\u@\\h:\\w\\$ " exec /bin/sh -i\''
  );
  return lines.join("\n") + "\n";
}
