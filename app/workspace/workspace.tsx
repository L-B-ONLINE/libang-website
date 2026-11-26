"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, LayoutDashboard, Search } from "@/components/site-icons";
import { Archive, Box, File, Folder, Grid2X2, List, Sparkles } from "lucide-react";
import Link from "@/components/site-link";
import { HeaderUtilities } from "../site-header";
import { mountWorkspace } from "./runtime";

const apps = [
  ["identity", "About L.B"], ["projects", "Project Explorer"], ["activity", "Activity Monitor"],
  ["terminal", "Terminal"], ["information", "Links"],
] as const;

const locations = {
  Projects: [
    { name: "Experiments", links: [{ name: "LokaWar", href: "https://github.com/L-B-ONLINE/LokaWar" }] },
    { name: "Development", links: [{ name: "eCore", href: "https://github.com/L-B-ONLINE/eCore" }] },
    { name: "Resources", links: [{ name: "Server list", href: "/servers" }] },
    { name: "Documents", links: [{ name: "Connection guide", href: "/guide" }] },
  ],
  Applications: [
    { name: "About L.B", app: "identity" },
    { name: "Activity Monitor", app: "activity" },
    { name: "Terminal", app: "terminal" },
    { name: "Links", app: "information" },
  ],
  Resources: [
    { name: "Community forum", href: "/forum" },
    { name: "Server guide", href: "/guide" },
  ],
  Archive: [{ name: "Server updates", href: "/servers/updates" }],
} as const;

const locationIcons = { Projects: Folder, Applications: Grid2X2, Resources: Sparkles, Archive };

function Explorer() {
  const [location, setLocation] = useState<keyof typeof locations>("Projects");
  const [folder, setFolder] = useState<number | null>(null);
  const [lastFolder, setLastFolder] = useState<number | null>(null);
  const [list, setList] = useState(false);
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState("");
  const selected = folder === null ? null : locations.Projects[folder];
  const entries = selected?.links ?? locations[location];
  const matches = entries.filter(({ name }) => name.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <>
      <div className="explorer-actions">
        <div className="explorer-navigation" aria-label="Folder navigation">
          <button type="button" aria-label="Up to Projects" disabled={folder === null} onClick={() => { setFolder(null); setQuery(""); }}><ArrowLeft size={19} /></button>
          <button type="button" aria-label="Return to folder" disabled={folder !== null || lastFolder === null} onClick={() => { setFolder(lastFolder); setQuery(""); }}><ArrowRight size={19} /></button>
          <span>{selected?.name ?? location}</span>
        </div>
        <div className="explorer-view">
          <button type="button" aria-label="List view" aria-pressed={list} onClick={() => setList(!list)}>{list ? <LayoutDashboard size={19} /> : <List size={19} />}</button>
          <button type="button" aria-label="Search this folder" aria-expanded={searching} onClick={() => { setSearching(!searching); setQuery(""); }}><Search size={21} /></button>
        </div>
      </div>
      <div className="explorer-body">
        <nav aria-label="Explorer locations">
          {(Object.keys(locations) as (keyof typeof locations)[]).map((name) => {
            const Icon = locationIcons[name];
            return <button type="button" key={name} aria-pressed={location === name} onClick={() => { setLocation(name); setFolder(null); setLastFolder(null); setQuery(""); }}><Icon size={16} />{name}</button>;
          })}
        </nav>
        <div className="explorer-files">
          {searching && <input type="search" aria-label="Filter files" placeholder="Search" value={query} onChange={(event) => setQuery(event.target.value)} />}
          <div className={list ? "folder-grid list-view" : "folder-grid"}>
            {matches.map((entry) => {
              const label = <>{"links" in entry ? <i className="folder-icon" aria-hidden="true" /> : <File className="file-icon" size={34} aria-hidden="true" />}<span>{entry.name}</span></>;
              if ("links" in entry) return <button type="button" key={entry.name} onClick={() => { const index = locations.Projects.indexOf(entry); setFolder(index); setLastFolder(index); setQuery(""); }}>{label}</button>;
              if ("app" in entry) return <button type="button" key={entry.name} data-open={entry.app}>{label}</button>;
              return <Link key={entry.name} href={entry.href}>{label}</Link>;
            })}
            {matches.length === 0 && <p>No matches.</p>}
          </div>
        </div>
      </div>
    </>
  );
}

function Terminal() {
  const [output, setOutput] = useState(["lb@workspace ~ % help", "Available applications:", "about projects links"]);
  const [command, setCommand] = useState("");
  function run(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = command.trim().toLowerCase();
    if (!value) return;
    setCommand("");
    if (value === "clear") { setOutput([]); return; }
    const app = apps.find(([id]) => id === value || (value === "about" && id === "identity") || (value === "links" && id === "information"));
    if (app) event.currentTarget.dispatchEvent(new CustomEvent("workspace:open", { bubbles: true, detail: app[0] }));
    const result = value === "help" ? ["Available applications:", "about projects links"] : app ? [app[1]] : ["Try help."];
    setOutput((lines) => [...lines, `lb@workspace ~ % ${value}`, ...result].slice(-80));
  }
  return <div className="terminal-body">
    <div role="log">{output.map((line, index) => <div key={index}>{line}</div>)}</div>
    <form onSubmit={run}><label htmlFor="workspace-command">lb@workspace ~ %</label><input id="workspace-command" aria-label="Terminal command" value={command} onChange={(event) => setCommand(event.target.value)} autoComplete="off" autoCapitalize="off" spellCheck={false} enterKeyHint="send" placeholder="▮" maxLength={80} /></form>
  </div>;
}

function Window({ app, children }: { app: typeof apps[number]; children: ReactNode }) {
  const [id, title] = app;
  return <section className="window" data-app={id} aria-labelledby={`title-${id}`}>
    <header className="window-titlebar">
      <div className="window-controls">
        <button type="button" data-action="close" aria-label={`Close ${title}`}><span>×</span></button>
        <button type="button" data-action="minimize" aria-label={`Minimize ${title}`}><span>−</span></button>
        <button type="button" data-action="maximize" aria-label={`Expand ${title}`} aria-pressed="false"><span>↗</span></button>
      </div>
      <h2><button type="button" id={`title-${id}`} data-focus>{title}</button></h2>
    </header>
    <div className="window-body">{children}</div>
  </section>;
}

const activity = [
  ["Dongwon RPG", "1,842", "Running"],
  ["Eclipse", "764", "Running"],
  ["ReAbility", "2,109", "Running"],
  ["SMP", "398", "Idle"],
];

export default function Workspace() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (root.current) return mountWorkspace(root.current);
  }, []);
  return (
    <div className="lb-workspace" ref={root} lang="en">
      <header className="system-bar">
        <button className="system-brand" type="button" data-open="identity" aria-label="About L.B">
          {/* Original L.B sculk artwork. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="brand-mark" src="/brand.png" width={32} height={32} alt="" /><strong>L.B</strong>
        </button>
        <button className="workspace-label" type="button" data-open="identity">Workspace</button>
        <details className="workspace-menu">
          <summary aria-label="Applications"><span>Applications</span><b aria-hidden="true">•••</b></summary>
          <nav aria-label="Applications">
            {apps.map(([id, title]) => <button type="button" key={id} data-open={id}>{title}</button>)}
            <button type="button" data-reset>Reset layout</button>
          </nav>
        </details>
        <div className="workspace-account"><HeaderUtilities appearance={false} /></div>
      </header>
      <main className="workspace-scene">
        <Window app={apps[0]}>
          <div className="about-body">
            <p className="about-eyebrow">Independent digital workspace</p>
            <h1>L.B ONLINE</h1>
            <p className="about-description">Projects, applications and experiments.<br />An independent Minecraft server group.</p>
          </div>
        </Window>
        <Window app={apps[1]}><Explorer /></Window>
        <Window app={apps[2]}>
          <table>
            <caption>Project Activity (Sample)</caption>
            <thead><tr><th scope="col">Project</th><th scope="col">Events</th><th scope="col">Status</th></tr></thead>
            <tbody>{activity.map(([name, events, status]) => <tr key={name}><th scope="row"><Box size={20} />{name}</th><td>{events}</td><td><i className={status === "Running" ? "running" : ""} />{status}</td></tr>)}</tbody>
          </table>
          <figure className="activity-chart">
            <figcaption>Events by project</figcaption>
            <div className="activity-bars">
              {activity.map(([name, events]) => (
                <div key={name}>
                  <span>{name}</span>
                  <meter min={0} max={2500} value={Number(events.replaceAll(",", ""))} aria-label={`${name}: ${events} events`} />
                </div>
              ))}
            </div>
          </figure>
        </Window>
        <Window app={apps[3]}><Terminal /></Window>
        <Window app={apps[4]}>
          <nav className="workspace-links" aria-label="Links">
            <a href="https://discord.libang.online"><img src="/discord-symbol.svg" width={22} height={22} alt="" />Discord<ArrowUpRight /></a>
            <a href="https://github.com/L-B-ONLINE"><img src="/github-mark.svg" width={22} height={22} alt="" />GitHub<ArrowUpRight /></a>
            <a href="https://minelist.kr/servers/16704-libang.online"><img src="/minelist-logo.png" width={22} height={22} alt="" />Minelist<ArrowUpRight /></a>
          </nav>
        </Window>
      </main>
    </div>
  );
}
