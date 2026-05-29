export interface Proc {
  pid: number;
  user: string;
  cpu: number;
  mem: number;
  cmd: string;
}

export const initialProcs: Proc[] = [
  { pid: 1, user: "root", cpu: 0.0, mem: 0.1, cmd: "/sbin/init splash" },
  { pid: 412, user: "root", cpu: 0.2, mem: 0.4, cmd: "systemd-journald" },
  { pid: 503, user: "root", cpu: 0.0, mem: 0.2, cmd: "NetworkManager" },
  { pid: 612, user: "root", cpu: 0.1, mem: 0.3, cmd: "sshd: /usr/sbin/sshd -D" },
  { pid: 814, user: "postgres", cpu: 0.0, mem: 1.2, cmd: "postgres: main" },
  { pid: 1024, user: "root", cpu: 1.7, mem: 0.8, cmd: "nmap -sV -p- 10.10.14.0/24" },
  { pid: 1337, user: "root", cpu: 6.4, mem: 2.1, cmd: "hashcat -m 1000 hash.txt rockyou.txt" },
  { pid: 1402, user: "root", cpu: 0.4, mem: 1.4, cmd: "metasploit: msfconsole" },
  { pid: 1555, user: "root", cpu: 0.3, mem: 0.6, cmd: "wireshark -k -i eth0" },
  { pid: 1820, user: "kali", cpu: 0.1, mem: 0.7, cmd: "xfce4-terminal" },
  { pid: 2044, user: "kali", cpu: 0.0, mem: 0.3, cmd: "bash" },
];

export function jitter(p: Proc): Proc {
  return {
    ...p,
    cpu: Math.max(0, +(p.cpu + (Math.random() - 0.5) * 0.6).toFixed(1)),
    mem: Math.max(0, +(p.mem + (Math.random() - 0.5) * 0.1).toFixed(1)),
  };
}
