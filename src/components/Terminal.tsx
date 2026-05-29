import { useEffect, useMemo, useRef, useState } from "react";
import {
  initialFs,
  getNode,
  resolvePath,
  prettyPath,
  type FsNode,
} from "@/lib/fakeFs";
import { initialProcs } from "@/lib/fakeProcesses";

type Line = { id: number; html: string };

const ASCII_LOGO = `       _____    __    _ _ 
      |  __ \\  / /   | (_)
      | |  | |/ /_ _ | |_ 
      | |  | | '_ \` || | |
      | |__| | (_| || | |
      |_____/ \\__,_||_|_|  rolling 2026.1
`;

const HELP = `available commands:
  help                show this help
  ls [path]           list directory
  cd <path>           change directory
  pwd                 print working directory
  cat <file>          print file contents
  echo <text>         print text
  whoami              current user
  uname -a            kernel info
  ps                  list processes
  top                 snapshot of top processes
  netstat             open ports
  ifconfig            network interfaces
  nmap <target>       run a (fake) port scan
  hydra <target>      run a (fake) brute force
  hashcat <file>      crack a (fake) hash
  msfconsole          launch metasploit (fake)
  cowsay <text>       a cow says something
  matrix              toggle matrix mode (esc to exit)
  neofetch            system info
  clear               clear the screen
  exit                close terminal
`;

interface Props {
  onExit?: () => void;
  onMatrix?: (on: boolean) => void;
}

export function Terminal({ onExit, onMatrix }: Props) {
  const [fs] = useState<FsNode>(initialFs);
  const [cwd, setCwd] = useState("/root");
  const [lines, setLines] = useState<Line[]>([]);
  const [input, setInput] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [histIdx, setHistIdx] = useState(-1);
  const [booted, setBooted] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const idRef = useRef(0);

  const push = (html: string) =>
    setLines((l) => [...l, { id: ++idRef.current, html }]);

  // boot sequence
  useEffect(() => {
    const boot = [
      "[  OK  ] Started Kali Linux rolling (2026.1)",
      "[  OK  ] Mounted /dev/sda1 on /",
      "[  OK  ] Started Network Manager",
      "[  OK  ] Started OpenSSH server daemon",
      "[  OK  ] Reached target Multi-User System",
      "[  OK  ] Loaded modules: nmap metasploit hydra hashcat wireshark",
      "",
      `<span class="text-terminal-magenta">${escapeHtml(ASCII_LOGO)}</span>`,
      `<span class="text-muted-foreground">Type <span class="text-terminal-cyan">help</span> to see available commands.</span>`,
      "",
    ];
    let i = 0;
    const tick = () => {
      if (i < boot.length) {
        push(`<span class="boot-line">${boot[i]}</span>`);
        i++;
        setTimeout(tick, 80);
      } else {
        setBooted(true);
        setTimeout(() => inputRef.current?.focus(), 50);
      }
    };
    tick();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [lines]);

  const prompt = useMemo(
    () =>
      `<span class="text-terminal-green">root@kali</span><span class="text-muted-foreground">:</span><span class="text-terminal-blue">${escapeHtml(
        prettyPath(cwd),
      )}</span><span class="text-terminal-red">#</span>`,
    [cwd],
  );

  const run = (raw: string) => {
    const cmd = raw.trim();
    push(`${prompt} ${escapeHtml(cmd)}`);
    if (!cmd) return;
    setHistory((h) => [...h, cmd]);
    setHistIdx(-1);

    const [name, ...args] = cmd.split(/\s+/);
    const out = execute(name, args);
    if (out !== null) push(out);
  };

  const execute = (name: string, args: string[]): string | null => {
    switch (name) {
      case "help":
        return wrap(HELP, "text-muted-foreground");
      case "clear":
        setLines([]);
        return null;
      case "exit":
        push(`<span class="text-terminal-yellow">logout</span>`);
        setTimeout(() => onExit?.(), 400);
        return null;
      case "whoami":
        return `<span class="text-terminal-green">root</span>`;
      case "pwd":
        return cwd;
      case "echo":
        return escapeHtml(args.join(" "));
      case "uname":
        return `Linux kali 6.8.0-kali1-amd64 #1 SMP PREEMPT_DYNAMIC Kali 6.8.9-1kali1 x86_64 GNU/Linux`;
      case "ls": {
        const target = args[0] ? resolvePath(cwd, args[0]) : cwd;
        const node = getNode(fs, target);
        if (!node) return err(`ls: cannot access '${args[0]}': No such file or directory`);
        if (node.type === "file") return target.split("/").pop() || "";
        return Object.entries(node.children)
          .map(([n, ch]) =>
            ch.type === "dir"
              ? `<span class="text-terminal-blue">${escapeHtml(n)}/</span>`
              : ch.type === "file" && n.endsWith(".py")
                ? `<span class="text-terminal-yellow">${escapeHtml(n)}*</span>`
                : `<span class="text-foreground">${escapeHtml(n)}</span>`,
          )
          .join("  ");
      }
      case "cd": {
        const target = resolvePath(cwd, args[0] || "/root");
        const node = getNode(fs, target);
        if (!node) return err(`cd: no such file or directory: ${args[0]}`);
        if (node.type !== "dir") return err(`cd: not a directory: ${args[0]}`);
        setCwd(target);
        return null;
      }
      case "cat": {
        if (!args[0]) return err("cat: missing operand");
        const target = resolvePath(cwd, args[0]);
        const node = getNode(fs, target);
        if (!node) return err(`cat: ${args[0]}: No such file or directory`);
        if (node.type !== "file") return err(`cat: ${args[0]}: Is a directory`);
        return `<pre class="whitespace-pre-wrap">${escapeHtml(node.content)}</pre>`;
      }
      case "ps":
        return [
          `<span class="text-terminal-cyan">  PID USER       %CPU %MEM COMMAND</span>`,
          ...initialProcs.map(
            (p) =>
              `${pad(p.pid.toString(), 5)} ${pad(p.user, 10)} ${pad(p.cpu.toFixed(1), 4)} ${pad(
                p.mem.toFixed(1),
                4,
              )} ${escapeHtml(p.cmd)}`,
          ),
        ].join("\n");
      case "top":
        return execute("ps", []);
      case "netstat":
        return [
          `<span class="text-terminal-cyan">Proto Local Address      Foreign Address     State       PID/Program</span>`,
          `tcp   0.0.0.0:22           0.0.0.0:*           LISTEN      612/sshd`,
          `tcp   127.0.0.1:5432       0.0.0.0:*           LISTEN      814/postgres`,
          `tcp   10.10.14.2:51422     10.10.14.7:4444     ESTAB       1337/nc`,
          `tcp   10.10.14.2:51500     1.1.1.1:443         ESTAB       1820/firefox`,
        ].join("\n");
      case "ifconfig":
        return [
          `<span class="text-terminal-yellow">eth0:</span> flags=4163  mtu 1500`,
          `        inet 10.10.14.2  netmask 255.255.255.0  broadcast 10.10.14.255`,
          `        ether de:ad:be:ef:13:37  txqueuelen 1000  (Ethernet)`,
          ``,
          `<span class="text-terminal-yellow">lo:</span>   flags=73  mtu 65536`,
          `        inet 127.0.0.1  netmask 255.0.0.0`,
        ].join("\n");
      case "nmap":
        if (!args[0]) return err("Usage: nmap <target>");
        return fakeScan(args[0]);
      case "hydra":
        return fakeHydra(args.join(" ") || "10.10.14.7");
      case "hashcat":
        return fakeHashcat(args[0] || "hash.txt");
      case "msfconsole":
        return msfBanner();
      case "neofetch":
        return neofetch();
      case "cowsay": {
        const t = args.join(" ") || "moo";
        const bar = "-".repeat(t.length + 2);
        return `<pre>${escapeHtml(
          ` ${bar}\n< ${t} >\n ${bar}\n        \\   ^__^\n         \\  (oo)\\_______\n            (__)\\       )\\/\\\n                ||----w |\n                ||     ||`,
        )}</pre>`;
      }
      case "matrix":
        onMatrix?.(true);
        return `<span class="text-terminal-green">entering the matrix... (press esc to exit)</span>`;
      case "sudo":
        return err("root is already root, calm down.");
      default:
        return err(`${name}: command not found`);
    }
  };

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      run(input);
      setInput("");
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!history.length) return;
      const idx = histIdx < 0 ? history.length - 1 : Math.max(0, histIdx - 1);
      setHistIdx(idx);
      setInput(history[idx]);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (histIdx < 0) return;
      const idx = histIdx + 1;
      if (idx >= history.length) {
        setHistIdx(-1);
        setInput("");
      } else {
        setHistIdx(idx);
        setInput(history[idx]);
      }
    } else if (e.key === "l" && e.ctrlKey) {
      e.preventDefault();
      setLines([]);
    }
  };

  return (
    <div
      className="relative h-full w-full overflow-hidden rounded-md bg-background/95 font-mono text-[13px] leading-relaxed terminal-shadow scanlines"
      onClick={() => inputRef.current?.focus()}
    >
      <div className="flex items-center gap-2 border-b border-border bg-taskbar px-3 py-1.5">
        <div className="flex gap-1.5">
          <span className="h-3 w-3 rounded-full bg-terminal-red" />
          <span className="h-3 w-3 rounded-full bg-terminal-yellow" />
          <span className="h-3 w-3 rounded-full bg-terminal-green" />
        </div>
        <span className="ml-2 text-xs text-muted-foreground">
          root@kali: {prettyPath(cwd)}
        </span>
      </div>

      <div
        ref={scrollRef}
        className="relative z-[2] h-[calc(100%-2.25rem)] overflow-y-auto px-4 py-3"
      >
        {lines.map((l) => (
          <div
            key={l.id}
            className="whitespace-pre-wrap break-words"
            dangerouslySetInnerHTML={{ __html: l.html }}
          />
        ))}
        {booted && (
          <div className="flex items-center gap-2">
            <span dangerouslySetInnerHTML={{ __html: prompt }} />
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKey}
              className="flex-1 bg-transparent text-foreground caret-terminal-green outline-none"
              autoFocus
              spellCheck={false}
              autoComplete="off"
            />
          </div>
        )}
      </div>
    </div>
  );
}

// helpers
function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
function err(msg: string) {
  return `<span class="text-terminal-red">${escapeHtml(msg)}</span>`;
}
function wrap(s: string, cls: string) {
  return `<span class="${cls}">${escapeHtml(s)}</span>`;
}
function pad(s: string, n: number) {
  return s.length >= n ? s : s + " ".repeat(n - s.length);
}

function fakeScan(target: string) {
  const ports = [
    [22, "ssh", "OpenSSH 9.6p1 Debian"],
    [80, "http", "nginx 1.24.0"],
    [443, "https", "nginx 1.24.0 (TLS 1.3)"],
    [3306, "mysql", "MySQL 8.0.36"],
    [8080, "http-proxy", "Apache Tomcat 10.1"],
  ];
  return [
    `Starting Nmap 7.95 ( https://nmap.org )`,
    `Nmap scan report for ${escapeHtml(target)}`,
    `Host is up (0.0021s latency).`,
    `<span class="text-terminal-cyan">PORT      STATE  SERVICE       VERSION</span>`,
    ...ports.map(
      ([p, s, v]) =>
        `${pad(`${p}/tcp`, 9)} <span class="text-terminal-green">open</span>   ${pad(
          s as string,
          13,
        )} ${escapeHtml(v as string)}`,
    ),
    ``,
    `Nmap done: 1 IP address (1 host up) scanned in 4.21 seconds`,
  ].join("\n");
}

function fakeHydra(target: string) {
  return [
    `Hydra v9.5 (c) 2024 by van Hauser/THC`,
    `[DATA] attacking ssh://${escapeHtml(target)}:22/`,
    `[ATTEMPT] target ${escapeHtml(target)} - login "root" - pass "123456"`,
    `[ATTEMPT] target ${escapeHtml(target)} - login "root" - pass "password"`,
    `[ATTEMPT] target ${escapeHtml(target)} - login "root" - pass "toor"`,
    `<span class="text-terminal-green">[22][ssh] host: ${escapeHtml(
      target,
    )}   login: root   password: toor</span>`,
    `1 of 1 target successfully completed, 1 valid password found`,
  ].join("\n");
}

function fakeHashcat(file: string) {
  return [
    `hashcat (v6.2.6) starting`,
    `Hash.Type........: MD5`,
    `Hash.Target......: ${escapeHtml(file)}`,
    `Time.Started.....: just now`,
    `Speed.#1.........: 12345.6 MH/s`,
    `Progress.........: 14344391/14344391 (100.00%)`,
    `<span class="text-terminal-green">Recovered........: 1/1 (100.00%) Digests</span>`,
    `<span class="text-terminal-yellow">5f4dcc3b5aa765d61d8327deb882cf99:password</span>`,
  ].join("\n");
}

function msfBanner() {
  return `<span class="text-terminal-red">
       =[ metasploit v6.4.0-dev                          ]
+ -- --=[ 2398 exploits - 1234 auxiliary - 412 post     ]
+ -- --=[ 968 payloads - 45 encoders - 11 nops          ]
+ -- --=[ 9 evasion                                     ]
</span>msf6 &gt; <span class="blink">_</span>`;
}

function neofetch() {
  return [
    `<span class="text-terminal-magenta">       _,met$$$$$gg.</span>          <span class="text-terminal-cyan">root@kali</span>`,
    `<span class="text-terminal-magenta">    ,g$$$$$$$$$$$$$$$P.</span>       <span class="text-muted-foreground">-----------</span>`,
    `<span class="text-terminal-magenta">  ,g$$P"     """Y$$.".</span>        <span class="text-terminal-cyan">OS:</span> Kali GNU/Linux Rolling`,
    `<span class="text-terminal-magenta"> ,$$P'              \`$$$.</span>     <span class="text-terminal-cyan">Kernel:</span> 6.8.0-kali1-amd64`,
    `<span class="text-terminal-magenta">',$$P       ,ggs.     \`$$b:</span>   <span class="text-terminal-cyan">Shell:</span> bash 5.2.21`,
    `<span class="text-terminal-magenta">\`d$$'     ,$P"'   .    $$$</span>   <span class="text-terminal-cyan">DE:</span> Xfce 4.20`,
    `<span class="text-terminal-magenta"> $$P      d$'     ,    $$P</span>   <span class="text-terminal-cyan">CPU:</span> Intel i9-14900K (32) @ 6.0GHz`,
    `<span class="text-terminal-magenta"> $$:      $$.   -    ,d$$'</span>   <span class="text-terminal-cyan">Memory:</span> 4218MiB / 32768MiB`,
    `<span class="text-terminal-magenta"> $$;      Y$b._   _,d$P'</span>     <span class="text-terminal-cyan">Uptime:</span> 1h 33m`,
  ].join("\n");
}
