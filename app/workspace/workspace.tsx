"use client";

import { useEffect, useRef, type ReactNode } from "react";
import Link from "@/components/site-link";
import CopyAddress from "../copy-address";
import { LiveStatus } from "../server-status-provider";
import { HeaderUtilities } from "../site-header";
import { mountWorkspace } from "./runtime";

function Sculk({ width, height, alt = "" }: { width: number; height: number; alt?: string }) {
  // This small, original brand image is already optimized.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/brand.png" width={width} height={height} alt={alt} />;
}

function WindowTitle({ id, children }: { id: string; children: ReactNode }) {
  return (
    <header className="window-titlebar" role="group">
      <div className="window-controls" role="group" aria-label="창 제어">
        <button type="button" data-window-action="close" aria-label="닫기" title="닫기"><span aria-hidden="true">×</span></button>
        <button type="button" data-window-action="minimize" aria-label="최소화" title="최소화"><span aria-hidden="true">−</span></button>
        <button type="button" data-window-action="maximize" aria-label="최대화" title="최대화"><span aria-hidden="true">↗</span></button>
      </div>
      <h2 id={`title-${id}`} lang="en">{children}</h2>
    </header>
  );
}

export default function Workspace() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (root.current) return mountWorkspace(root.current);
  }, []);
  return (
    <div className="lb-workspace" ref={root}>
      <svg className="icon-library" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <symbol id="icon-identity" viewBox="0 0 20 20"><rect x="2.75" y="4" width="14.5" height="12" rx="1.1"/><path d="M5.7 12.8a2.3 2.3 0 0 1 4.4 0M10.6 8h3.7m-3.7 3h3.7"/><circle cx="7.9" cy="8.3" r="1.15"/></symbol>
        <symbol id="icon-folder" viewBox="0 0 20 20"><path d="M3 5.5h5.3l1.55 1.6H17v7.7c0 .7-.55 1.2-1.2 1.2H4.2c-.65 0-1.2-.5-1.2-1.2Z"/></symbol>
        <symbol id="icon-activity" viewBox="0 0 20 20"><path d="M2.5 10h3l2-4.5 3.1 8.8 2.25-4.3h4.65"/></symbol>
        <symbol id="icon-terminal" viewBox="0 0 20 20"><path d="m4.5 6.1 3.8 3.9-3.8 3.9m6.25 0h4.7"/></symbol>
        <symbol id="icon-links" viewBox="0 0 20 20"><path d="M8.1 11.9 12 8m-4.85 5.1-1.2 1.2a2.6 2.6 0 1 1-3.7-3.7l2.6-2.6a2.6 2.6 0 0 1 3.7 0m3.3-1.1 1.2-1.2a2.6 2.6 0 1 1 3.7 3.7l-2.6 2.6a2.6 2.6 0 0 1-3.7 0"/></symbol>
        <symbol id="icon-reset" viewBox="0 0 20 20"><path d="M4 7a6.4 6.4 0 1 1-.15 6.3M4 3.5V7h3.5"/></symbol>
        <symbol id="icon-file" viewBox="0 0 20 20"><path d="M5 3h6l4 4v10H5Zm6 0v4h4M8 11h4m-4 3h4"/></symbol>
        <symbol id="icon-external" viewBox="0 0 20 20"><path d="M10.3 4.2h5.5v5.5m-.4-5.1-7.3 7.3M7 5.7H4.3v10h10V13"/></symbol>
      </svg>

      <header className="system-bar">
        <button className="system-brand" type="button" data-open="identity" aria-label="L.B ONLINE 소개 열기">
          <Sculk width={32} height={24} />
          <span lang="en">L.B</span>
        </button>
        <button className="workspace-label" type="button" data-open="identity">Workspace</button>
        <details className="workspace-menu">
          <summary aria-label="응용 프로그램 메뉴"><span className="desktop-menu-label">Applications</span><span className="mobile-menu-label" aria-hidden="true">…</span></summary>
        <nav className="app-nav" aria-label="응용 프로그램">
          <button type="button" data-open="identity"><svg className="icon" aria-hidden="true"><use href="#icon-identity"></use></svg><span>소개</span></button>
          <button type="button" data-open="projects"><svg className="icon" aria-hidden="true"><use href="#icon-folder"></use></svg><span>프로젝트</span></button>
          <button type="button" data-open="activity"><svg className="icon" aria-hidden="true"><use href="#icon-activity"></use></svg><span>활동</span></button>
          <button type="button" data-open="terminal"><svg className="icon" aria-hidden="true"><use href="#icon-terminal"></use></svg><span>터미널</span></button>
          <button type="button" data-open="information"><svg className="icon" aria-hidden="true"><use href="#icon-links"></use></svg><span>링크</span></button>
        </nav>
        </details>
        <div className="workspace-tools">
          <HeaderUtilities appearance={false} />
          <button className="reset-layout" type="button" id="reset-layout" aria-label="창 배치 초기화" title="창 배치 초기화">
            <svg className="icon" aria-hidden="true"><use href="#icon-reset"></use></svg>
            <span>배치 초기화</span>
          </button>
        </div>
      </header>

      <main className="workspace" id="desktop" tabIndex={-1}>
        <section className="window" id="window-identity" data-app="identity" data-label="소개" aria-labelledby="title-identity" tabIndex={-1}>
          <WindowTitle id="identity">About L.B</WindowTitle>
          <div className="window-content identity-content">
            <p className="identity-eyebrow" lang="en">Independent digital workspace</p>
            <div className="identity-top">
              <div className="wordmark"><h1 lang="en">L.B ONLINE</h1></div>
            </div>
            <p lang="en">Projects, applications and experiments.<br />An independent Minecraft server group.</p>
            <div className="identity-actions">
              <button type="button" className="text-button" data-open="projects">프로젝트 보기</button>
              <Link href="/guide#connect">접속 안내</Link>
            </div>
            <LiveStatus compact />
          </div>
        </section>

        <section className="window" id="window-projects" data-app="projects" data-label="프로젝트" aria-labelledby="title-projects" tabIndex={-1}>
          <WindowTitle id="projects">Project Explorer</WindowTitle>
          <div className="window-content explorer-content">
            <div className="explorer-toolbar">
              <span><svg className="icon" aria-hidden="true"><use href="#icon-folder"></use></svg>프로젝트 <span className="breadcrumb" id="project-breadcrumb">/ 전체</span></span>
              <a href="https://github.com/L-B-ONLINE" lang="en">GitHub <svg className="icon" aria-hidden="true"><use href="#icon-external"></use></svg></a>
            </div>
            <div className="explorer-layout">
              <div className="project-filters" role="group" aria-label="프로젝트 유형">
                <button type="button" data-filter="all" aria-pressed="true"><svg className="icon" aria-hidden="true"><use href="#icon-folder"></use></svg>전체</button>
                <button type="button" data-filter="plugin" aria-pressed="false"><svg className="icon" aria-hidden="true"><use href="#icon-folder"></use></svg>플러그인</button>
                <button type="button" data-filter="website" aria-pressed="false"><svg className="icon" aria-hidden="true"><use href="#icon-folder"></use></svg>웹사이트</button>
              </div>
              <div className="project-records">
                <ul className="project-list" aria-label="프로젝트 목록">
                  <li data-kind="plugin"><button type="button" data-project="ecore" aria-pressed="true"><svg className="icon" aria-hidden="true"><use href="#icon-folder"></use></svg><strong lang="en">eCore</strong><span lang="en">Kotlin</span></button></li>
                  <li data-kind="plugin"><button type="button" data-project="lokawar" aria-pressed="false"><svg className="icon" aria-hidden="true"><use href="#icon-folder"></use></svg><strong lang="en">LokaWar</strong><span lang="en">Java</span></button></li>
                  <li data-kind="website"><button type="button" data-project="website" aria-pressed="false"><svg className="icon" aria-hidden="true"><use href="#icon-folder"></use></svg><strong lang="en">L.B ONLINE 웹사이트</strong><span lang="en">TypeScript</span></button></li>
                </ul>
                <div className="project-detail" id="project-detail" aria-live="polite">
                  <h3 id="project-name" lang="en">eCore</h3>
                  <p id="project-description">Eclipse용 Minecraft Java 서버 코어입니다.</p>
                  <a id="project-source" href="https://github.com/L-B-ONLINE/eCore">저장소 보기 <svg className="icon" aria-hidden="true"><use href="#icon-external"></use></svg></a>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="window" id="window-activity" data-app="activity" data-label="활동" aria-labelledby="title-activity" tabIndex={-1}>
          <WindowTitle id="activity">Activity Monitor</WindowTitle>
          <div className="window-content activity-content">
            <div className="activity-heading">
              <h3>최근 기록</h3>
              <Link href="/servers/updates">서버 소식 <svg className="icon" aria-hidden="true"><use href="#icon-external"></use></svg></Link>
            </div>
            <ol className="activity-list">
              <li><a href="https://github.com/L-B-ONLINE/eCore/commit/15a246c0de880494175d3eb77297b3324467ff20"><time dateTime="2026-11-19">11.19</time><span>eCore 1.0.0 추가</span><span className="activity-source">GitHub</span></a></li>
              <li><Link href="/forum/16"><time dateTime="2026-11-12">11.12</time><span>개발 다시 시작합니다</span><span className="activity-source">포럼</span></Link></li>
              <li><Link href="/servers/updates"><time dateTime="2026-11-09">11.09</time><span>동원 로드맵을 공개합니다</span><span className="activity-source">서버 소식</span></Link></li>
              <li><a href="https://github.com/L-B-ONLINE/LokaWar/commit/f1312d365869c32617bf35d481543df8046b0b84"><time dateTime="2026-09-13">09.13</time><span>LokaWar 초기 구현</span><span className="activity-source">GitHub</span></a></li>
            </ol>
          </div>
        </section>

        <section className="window" id="window-terminal" data-app="terminal" data-label="터미널" aria-labelledby="title-terminal" tabIndex={-1}>
          <WindowTitle id="terminal">Terminal</WindowTitle>
          <div className="window-content terminal-content">
            <div className="terminal-output" id="terminal-output" role="log" aria-live="polite" aria-label="터미널 출력"><p>명령어를 보려면 <code>help</code>를 입력하세요.</p><p><code>about</code> · <code>projects</code> · <code>links</code></p></div>
            <form id="terminal-form" className="terminal-form" autoComplete="off">
              <label htmlFor="terminal-command" className="prompt-label" aria-label="터미널 명령어">›</label>
              <input id="terminal-command" name="command" type="text" spellCheck={false} autoCapitalize="off" aria-label="터미널 명령어" maxLength={80} enterKeyHint="send" />
              <button type="submit">실행</button>
            </form>
          </div>
        </section>

        <section className="window" id="window-information" data-app="information" data-label="링크" aria-labelledby="title-information" tabIndex={-1}>
          <WindowTitle id="information">Links</WindowTitle>
          <div className="window-content information-content">
            <ul className="resource-list">
              <li><a href="https://discord.libang.online"><span lang="en">Discord</span><svg className="icon" aria-hidden="true"><use href="#icon-external"></use></svg></a></li>
              <li><Link href="/forum">포럼<svg className="icon" aria-hidden="true"><use href="#icon-external"></use></svg></Link></li>
              <li><Link href="/servers">서버 목록<svg className="icon" aria-hidden="true"><use href="#icon-external"></use></svg></Link></li>
              <li><Link href="/guide#connect">접속 안내<svg className="icon" aria-hidden="true"><use href="#icon-external"></use></svg></Link></li>
            </ul>
            <CopyAddress className="workspace-copy" showAddress />
          </div>
        </section>

        <div className="empty-workspace" id="empty-workspace" hidden>
          <p>열린 창이 없습니다.</p>
          <button type="button" className="text-button" data-open="identity">소개 열기</button>
        </div>

        <noscript><p className="noscript-note">창을 이동하거나 전환하려면 JavaScript를 켜세요. 프로젝트와 커뮤니티 링크는 계속 이용할 수 있습니다.</p></noscript>
      </main>

      <footer className="system-footer">
        <span lang="en">L.B ONLINE</span>
        <a href="https://minelist.kr/servers/16704-libang.online">마인리스트</a>
        <span>공식 Minecraft 제품이 아닙니다. Mojang 또는 Microsoft와 제휴하지 않습니다.</span>
      </footer>
    </div>
  );
}
