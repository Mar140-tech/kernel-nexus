import { createFileRoute } from "@tanstack/react-router";
import { Desktop } from "@/components/Desktop";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Kali Web — Hacker Terminal Simulator" },
      {
        name: "description",
        content:
          "A Kali Linux–inspired in-browser hacker desktop with a fake shell, processes, filesystem, and tools like nmap, hydra, and hashcat.",
      },
      { property: "og:title", content: "Kali Web — Hacker Terminal Simulator" },
      {
        property: "og:description",
        content:
          "Boot into a themed Kali desktop in your browser. Run fake nmap, hydra, hashcat, and explore a simulated filesystem.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  return <Desktop />;
}
