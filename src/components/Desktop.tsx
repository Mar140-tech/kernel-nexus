import { useEffect, useRef, useState } from "react";
import {
  Terminal as TerminalIcon,
  Activity,
  FolderTree,
  Wifi,
  Volume2,
  Battery,
  Shield,
  Bug,
  Search,
  Network,
} from "lucide-react";
import { Terminal } from "./Terminal";
import { MatrixRain } from "./MatrixRain";
import { initialProcs, jitter, type Proc } from "@/lib/fakeProcesses";

type WindowKind = "terminal" | "procs" | "files";

interface Win {
  id: number;
  kind: WindowKind;
  title: string;
  x: number;
  y: number;
  w: number;
  h: number;
  z: number;
  minimized: boolean;
}

const APPS: { kind: WindowKind; label: string; icon: typeof TerminalIcon }[] = [
  { kind: "terminal", label: "Terminal", icon: TerminalIcon },
  { kind: "procs", label: "Sys Monitor", icon: Activity },
  { kind: "files", label: "Files", icon: FolderTree },
];

export function Desktop() {
  const [wins, setWins] = useState<Win[]>([]);
  const [matrix, setMatrix] = useState(false);
  const [clock, setClock] = useState(() => new Date());
  const zRef = useRef(10);
  const idRef = useRef(0);

  useEffect(() => {
    const t = setInterval(() => setClock(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  // open a terminal by default
  useEffect(() => {
    open("terminal");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const open = (kind: WindowKind) => {
    const existing = wins.find((w) => w.kind === kind);
    if (existing) {
      focus(existing.id);
      setWins((ws) =>
        ws.map((w) => (w.id === existing.id ? { ...w, minimized: false } : w)),
      );
      return;
    }
    zRef.current += 1;
    const id = ++idRef.current;
    const offset = wins.length * 24;
    const isMobile = window.innerWidth < 768;
    const w: Win = {
      id,
      kind,
      title: APPS.find((a) => a.kind === kind)!.label,
      x: isMobile ? 8 : 80 + offset,
      y: isMobile ? 40 : 60 + offset,
      w: isMobile ? window.innerWidth - 16 : kind === "terminal" ? 720 : 560,
      h: isMobile ? window.innerHeight - 100 : kind === "terminal" ? 440 : 420,
      z: zRef.current,
      minimized: false,
    };
    setWins((ws) => [...ws, w]);
  };

  const close = (id: number) => setWins((ws) => ws.filter((w) => w.id !== id));
  const focus = (id: number) => {
    zRef.current += 1;
    const z = zRef.current;
    setWins((ws) => ws.map((w) => (w.id === id ? { ...w, z } : w)));
  };
  const toggleMin = (id: number) =>
    setWins((ws) => ws.map((w) => (w.id === id ? { ...w, minimized: !w.minimized } : w)));

  const move = (id: number, dx: number, dy: number) =>
    setWins((ws) =>
      ws.map((w) =>
        w.id === id
          ? {
              ...w,
              x: Math.max(0, Math.min(window.innerWidth - 120, w.x + dx)),
              y: Math.max(0, Math.min(window.innerHeight - 80, w.y + dy)),
            }
          : w,
      ),
    );

  return (
    <div className="relative h-screen w-screen overflow-hidden">
      {/* top bar */}
      <div className="absolute inset-x-0 top-0 z-40 flex h-8 items-center justify-between border-b border-border bg-taskbar/95 px-3 text-xs backdrop-blur">
        <div className="flex items-center gap-3">
          <Shield className="h-4 w-4 text-terminal-cyan text-glow" />
          <span className="font-semibold tracking-wide text-terminal-cyan">KALI</span>
          <span className="hidden text-muted-foreground sm:inline">Applications</span>
          <span className="hidden text-muted-foreground sm:inline">Places</span>
        </div>
        <div className="flex items-center gap-3 text-muted-foreground">
          <Wifi className="h-3.5 w-3.5" />
          <Volume2 className="hidden h-3.5 w-3.5 sm:block" />
          <Battery className="hidden h-3.5 w-3.5 sm:block" />
          <span className="font-mono tabular-nums text-foreground">
            {clock.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </span>
        </div>
      </div>

      {/* desktop background art */}
      <DesktopArt />

      {/* windows */}
      {wins.map(
        (w) =>
          !w.minimized && (
            <Window
              key={w.id}
              win={w}
              onClose={() => close(w.id)}
              onFocus={() => focus(w.id)}
              onMinimize={() => toggleMin(w.id)}
              onMove={(dx, dy) => move(w.id, dx, dy)}
            >
              {w.kind === "terminal" && (
                <Terminal onExit={() => close(w.id)} onMatrix={(on) => setMatrix(on)} />
              )}
              {w.kind === "procs" && <ProcessMonitor />}
              {w.kind === "files" && <FileBrowser />}
            </Window>
          ),
      )}

      {/* dock */}
      <div className="absolute inset-x-0 bottom-0 z-40 flex h-14 items-center justify-between border-t border-border bg-taskbar/95 px-3 backdrop-blur">
        <div className="flex items-center gap-1.5">
          {APPS.map((a) => (
            <button
              key={a.kind}
              onClick={() => open(a.kind)}
              className="group flex h-10 w-10 items-center justify-center rounded-md border border-transparent text-muted-foreground transition hover:border-border hover:bg-secondary hover:text-terminal-cyan"
              title={a.label}
            >
              <a.icon className="h-5 w-5" />
            </button>
          ))}
          <div className="mx-1.5 h-6 w-px bg-border" />
          {wins.map((w) => (
            <button
              key={w.id}
              onClick={() => {
                if (w.minimized) toggleMin(w.id);
                else focus(w.id);
              }}
              className="h-10 rounded-md border border-border/60 bg-secondary/60 px-3 text-[11px] text-foreground hover:border-primary/60"
            >
              {w.title}
            </button>
          ))}
        </div>
        <div className="hidden items-center gap-2 text-[11px] text-muted-foreground sm:flex">
          <Bug className="h-3.5 w-3.5 text-terminal-magenta" />
          <span>0 incidents</span>
          <span className="mx-1">·</span>
          <Network className="h-3.5 w-3.5 text-terminal-green" />
          <span>eth0 10.10.14.2</span>
        </div>
      </div>

      {matrix && <MatrixRain onExit={() => setMatrix(false)} />}
    </div>
  );
}

function DesktopArt() {
  return (
    <div className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center">
      <div className="relative">
        <Shield className="h-[40vh] w-[40vh] text-primary/[0.06]" strokeWidth={1} />
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-center text-[10px] tracking-[0.4em] text-muted-foreground/30">
          <div>KALI · 2026.1</div>
          <div>THE QUIETER YOU BECOME</div>
          <div>THE MORE YOU ARE ABLE TO HEAR</div>
        </div>
      </div>
    </div>
  );
}

function Window({
  win,
  children,
  onClose,
  onFocus,
  onMinimize,
  onMove,
}: {
  win: Win;
  children: React.ReactNode;
  onClose: () => void;
  onFocus: () => void;
  onMinimize: () => void;
  onMove: (dx: number, dy: number) => void;
}) {
  const dragRef = useRef<{ x: number; y: number } | null>(null);

  const onPointerDown = (e: React.PointerEvent) => {
    onFocus();
    dragRef.current = { x: e.clientX, y: e.clientY };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    dragRef.current = { x: e.clientX, y: e.clientY };
    onMove(dx, dy);
  };
  const onPointerUp = (e: React.PointerEvent) => {
    dragRef.current = null;
    (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
  };

  return (
    <div
      className="absolute flex flex-col overflow-hidden rounded-lg border border-border bg-card terminal-shadow"
      style={{ left: win.x, top: win.y, width: win.w, height: win.h, zIndex: win.z }}
      onMouseDown={onFocus}
    >
      <div
        className="flex h-8 cursor-move items-center justify-between border-b border-border bg-taskbar px-2 select-none"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
      >
        <span className="text-[11px] font-medium text-muted-foreground">{win.title}</span>
        <div className="flex items-center gap-1.5">
          <button
            onClick={onMinimize}
            className="h-3 w-3 rounded-full bg-terminal-yellow hover:opacity-80"
            aria-label="minimize"
          />
          <button
            onClick={onClose}
            className="h-3 w-3 rounded-full bg-terminal-red hover:opacity-80"
            aria-label="close"
          />
        </div>
      </div>
      <div className="relative flex-1 overflow-hidden">{children}</div>
    </div>
  );
}

function ProcessMonitor() {
  const [procs, setProcs] = useState<Proc[]>(initialProcs);
  useEffect(() => {
    const t = setInterval(() => setProcs((ps) => ps.map(jitter)), 1500);
    return () => clearInterval(t);
  }, []);
  const totalCpu = procs.reduce((a, p) => a + p.cpu, 0);
  const totalMem = procs.reduce((a, p) => a + p.mem, 0);

  return (
    <div className="h-full overflow-auto bg-background p-3 font-mono text-[12px]">
      <div className="mb-3 grid grid-cols-2 gap-3 text-[11px]">
        <Meter label="CPU" value={totalCpu} max={100} color="text-terminal-cyan" />
        <Meter label="MEM" value={totalMem} max={32} color="text-terminal-magenta" suffix=" GB" />
      </div>
      <table className="w-full">
        <thead>
          <tr className="text-left text-terminal-cyan">
            <th className="py-1 pr-2">PID</th>
            <th className="pr-2">USER</th>
            <th className="pr-2">CPU%</th>
            <th className="pr-2">MEM%</th>
            <th>COMMAND</th>
          </tr>
        </thead>
        <tbody>
          {procs.map((p) => (
            <tr key={p.pid} className="border-t border-border/40 hover:bg-secondary/40">
              <td className="py-1 pr-2 text-muted-foreground">{p.pid}</td>
              <td className="pr-2 text-terminal-green">{p.user}</td>
              <td className="pr-2 tabular-nums">{p.cpu.toFixed(1)}</td>
              <td className="pr-2 tabular-nums">{p.mem.toFixed(1)}</td>
              <td className="truncate">{p.cmd}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Meter({
  label,
  value,
  max,
  color,
  suffix = "%",
}: {
  label: string;
  value: number;
  max: number;
  color: string;
  suffix?: string;
}) {
  const pct = Math.min(100, (value / max) * 100);
  return (
    <div className="rounded border border-border bg-card p-2">
      <div className="mb-1 flex items-center justify-between">
        <span className={color}>{label}</span>
        <span className="tabular-nums text-muted-foreground">
          {value.toFixed(1)}
          {suffix}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded bg-secondary">
        <div
          className="h-full bg-gradient-to-r from-terminal-cyan to-terminal-magenta transition-[width]"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function FileBrowser() {
  const tree = [
    { path: "/root", kind: "dir" },
    { path: "/root/.bashrc", kind: "file" },
    { path: "/root/loot.txt", kind: "file" },
    { path: "/root/notes", kind: "dir" },
    { path: "/root/notes/recon.md", kind: "file" },
    { path: "/root/notes/todo.md", kind: "file" },
    { path: "/root/tools", kind: "dir" },
    { path: "/root/tools/exploit.py", kind: "file" },
    { path: "/root/tools/payload.bin", kind: "file" },
    { path: "/etc/os-release", kind: "file" },
    { path: "/etc/hosts", kind: "file" },
    { path: "/var/log/auth.log", kind: "file" },
  ];
  return (
    <div className="h-full overflow-auto bg-background p-3 font-mono text-[12px]">
      <div className="mb-2 flex items-center gap-2 rounded border border-border bg-input px-2 py-1 text-muted-foreground">
        <Search className="h-3.5 w-3.5" />
        <span>~/</span>
      </div>
      <ul className="space-y-0.5">
        {tree.map((n) => {
          const depth = n.path.split("/").filter(Boolean).length;
          const name = n.path.split("/").pop();
          return (
            <li
              key={n.path}
              className="flex items-center gap-2 rounded px-1 py-0.5 hover:bg-secondary/50"
              style={{ paddingLeft: depth * 12 }}
            >
              <FolderTree
                className={`h-3.5 w-3.5 ${
                  n.kind === "dir" ? "text-terminal-blue" : "text-muted-foreground"
                }`}
              />
              <span className={n.kind === "dir" ? "text-terminal-blue" : "text-foreground"}>
                {name}
                {n.kind === "dir" ? "/" : ""}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
