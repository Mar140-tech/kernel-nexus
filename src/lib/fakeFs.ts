// In-memory fake filesystem for the Kali terminal
export type FsNode =
  | { type: "dir"; children: Record<string, FsNode> }
  | { type: "file"; content: string };

export const dir = (children: Record<string, FsNode> = {}): FsNode => ({
  type: "dir",
  children,
});
export const file = (content: string): FsNode => ({ type: "file", content });

export const initialFs: FsNode = dir({
  root: dir({
    ".bashrc": file(
      `# ~/.bashrc — root\nalias ll='ls -la'\nalias ports='netstat -tulpn'\nexport PS1='\\u@kali:\\w# '\n`,
    ),
    "loot.txt": file(
      `Targets engaged:\n  - 10.10.14.7   :: ssh open\n  - 10.10.14.12  :: smb open\n  - 192.168.1.55 :: http 8080\n`,
    ),
    notes: dir({
      "recon.md": file(
        `# Recon notes\n- nmap full sweep on /24\n- enum4linux against .12\n- gobuster on 8080\n`,
      ),
      "todo.md": file(`- privesc on box 7\n- crack hash dump\n- exfil via dns\n`),
    }),
    tools: dir({
      "payload.bin": file(`<binary blob — 4.2kb>\n`),
      "exploit.py": file(
        `#!/usr/bin/env python3\nimport socket\n# CVE-2024-0xDEAD — staged reverse shell\nHOST="10.10.14.7"\nPORT=4444\n# ... redacted ...\n`,
      ),
    }),
  }),
  etc: dir({
    "os-release": file(
      `NAME="Kali GNU/Linux"\nVERSION="2026.1"\nID=kali\nPRETTY_NAME="Kali GNU/Linux Rolling"\n`,
    ),
    hostname: file(`kali\n`),
    hosts: file(
      `127.0.0.1   localhost\n127.0.1.1   kali\n10.10.14.7  target-alpha\n`,
    ),
  }),
  var: dir({
    log: dir({
      "auth.log": file(
        `May 29 03:14 sshd[1337]: Accepted publickey for root from 10.10.14.7\nMay 29 03:15 sudo: root : TTY=pts/0 ; PWD=/root ; COMMAND=/usr/bin/nmap\n`,
      ),
      "syslog": file(`May 29 03:14 kali kernel: [   0.00] Linux booting...\n`),
    }),
  }),
  usr: dir({
    share: dir({
      wordlists: dir({
        "rockyou.txt": file(`<14,344,391 entries>\n`),
      }),
    }),
  }),
});

export function resolvePath(cwd: string, target: string): string {
  if (!target) return cwd;
  const parts = (target.startsWith("/") ? target : cwd + "/" + target).split("/");
  const out: string[] = [];
  for (const p of parts) {
    if (!p || p === ".") continue;
    if (p === "..") out.pop();
    else out.push(p);
  }
  return "/" + out.join("/");
}

export function getNode(fs: FsNode, path: string): FsNode | null {
  const parts = path.split("/").filter(Boolean);
  let node: FsNode = fs;
  for (const p of parts) {
    if (node.type !== "dir" || !node.children[p]) return null;
    node = node.children[p];
  }
  return node;
}

export function prettyPath(path: string): string {
  if (path === "/root") return "~";
  if (path.startsWith("/root/")) return "~" + path.slice(5);
  return path;
}
