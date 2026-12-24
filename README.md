# AI Project Room

A local multi-agent project workspace where ChatGPT, Gemini, Grok and Mistral work on real projects together — a task board on the left, documents and a live Figma canvas in the center, agent chat on the right, and a human review gate before anything is marked done.

- Agents run through their logged-in subscription CLIs (Codex, Antigravity, Grok Build, Vibe). No API keys.
- Design tasks edit the Figma canvas directly through OAuth-authorized Figma MCP; the embedded canvas syncs live.
- Broadcast messages run all enabled agents in parallel, each seeing only the conversation snapshot from before its own reply.
- Per-agent usage lookup and on/off toggles; shared rules in `rules.md` govern how agents talk and report.
- Local-only: binds to 127.0.0.1, no tunnel, no automatic conversation.

---

# AI 프로젝트 룸

사업 프로젝트를 AI 모델들과 함께 진행하는 로컬 전용 워크스페이스입니다.
왼쪽 작업 보드, 가운데 문서·디자인(Figma) 산출물, 오른쪽 에이전트 대화로 구성됩니다.
서버는 이 컴퓨터 안에서만 실행되고(127.0.0.1:8340), 외부 접속이나 터널은 없습니다.
자동 대화는 없으며, 작업 카드의 실행 버튼이나 대화 멘션으로 지시할 때만 AI가 일합니다.

## 설치와 실행 (Windows)

1. zip을 바탕화면이나 문서 폴더처럼 쓰기 가능한 위치에 풉니다. 폴더 전체를 그대로 두세요.
2. `3-AI-상태확인.bat`을 실행해 ChatGPT(Codex), Gemini(agy), Mistral(vibe), Grok(grok) 설치·로그인과
   Codex-Figma 연결 상태를 확인합니다.
3. Figma가 미연결로 나오면 아래 "Figma 연결" 순서를 먼저 진행합니다.
4. `1-프로젝트룸-실행.bat`을 실행하면 브라우저가 열립니다. 주소는 http://127.0.0.1:8340 입니다.
   사용하는 동안 실행 창을 닫지 마세요.
5. 종료는 `2-프로젝트룸-종료.bat`, Windows 로그인 시 자동 시작은 `5-자동실행-켜기.bat`,
   해제는 `6-자동실행-끄기.bat`입니다.

배포 zip에는 Node.js가 동봉되어 있습니다. 저장소에서 직접 실행하려면 Node.js 18 이상이 필요합니다 (`node server.mjs`).

## AI CLI 로그인 확인

이 프로그램은 API 키를 쓰지 않고, 이미 로그인된 구독 CLI를 호출합니다.

- ChatGPT: Codex CLI. 터미널에서 `codex login status`로 확인합니다.
- Gemini: Antigravity CLI(`agy`). 터미널에서 `agy login --status`로 확인합니다.
- Mistral: Vibe CLI(`vibe`).
- Grok: Grok Build CLI(`grok`). 무료 요금제 계정 로그인으로 씁니다.
  없으면 `7-Grok-설치-로그인.bat`을 실행해 설치와 브라우저 로그인을 마칩니다.
- Gemini와 Grok에게도 디자인 작업을 맡기려면 `8-Figma-추가연결.bat`을 한 번 실행해
  두 CLI에도 Figma MCP를 연결합니다. (ChatGPT는 `4-Figma-연결하기.bat`)

로그인이 안 되어 있으면 각 CLI의 로그인 명령을 터미널에서 직접 실행해 브라우저 승인까지
마친 뒤, `3-AI-상태확인.bat`으로 다시 확인하세요.
비밀번호, 인증코드, API 키, 토큰을 채팅이나 파일에 입력하지 마세요.

## Figma 연결 (중요: 한 번 더 연결해야 합니다)

ChatGPT 웹/앱에 연결된 Figma는 로컬 프로그램이 가져올 수 없습니다.
이 프로젝트 룸에서 ChatGPT가 Figma 캔버스를 직접 수정하려면,
이 컴퓨터의 **Codex에도 Figma MCP를 한 번 더 연결**해야 합니다.

1. `4-Figma-연결하기.bat`을 실행합니다.
   내부적으로 `codex mcp add figma --url https://mcp.figma.com/mcp` 명령이 실행됩니다.
2. 브라우저가 열리고 Figma 로그인/승인(OAuth) 화면이 나옵니다. 직접 승인해 주세요.
3. 연결이 끝나면 bat이 `codex mcp list` 결과를 보여줍니다. 목록에 figma가 보이면 완료입니다.
4. 프로젝트 룸 디자인 탭 상단에 "Codex-Figma MCP 연결됨"이 표시되는지 확인합니다.
   (상태는 최대 1분 캐시되므로, 바로 안 바뀌면 잠시 뒤 새로고침하세요.)

연결을 다시 하려면 터미널에서 `codex mcp remove figma`를 실행한 뒤
`4-Figma-연결하기.bat`을 다시 실행하세요.

## 사용법

- **프로젝트**: 왼쪽 위에서 프로젝트를 바꾸거나 새로 만듭니다.
  프로젝트마다 `data/projects/<이름>/` 폴더가 생기고 brief.md, docs/, design/,
  research/, reviews/, decisions.md가 들어갑니다.
- **작업 보드**: 작업을 추가하고 담당·검수자를 지정합니다. 실행 버튼을 누르면 담당
  에이전트가 프로젝트 폴더에서 작업하고, 끝나면 검수 상태로 넘어갑니다.
  검수 승인/수정 요청 결과는 decisions.md에 자동 기록됩니다.
- **디자인 탭**: Figma 파일 링크(https://www.figma.com/design/...)를 붙여넣고
  '연결'을 누르면 가운데에 캔버스가 라이브로 보입니다. 디자인 작업을 실행하면
  담당 에이전트(ChatGPT·Gemini·Grok)가 Figma MCP 도구로 캔버스를 직접 수정하고,
  임베드된 캔버스가 새로고침 없이 실시간으로 동기화됩니다. 임베드가 비어 보이면 Figma 파일 공유 권한
  (링크 있는 사용자 보기)을 확인하세요.
- **문서 탭**: 프로젝트 폴더의 마크다운 문서를 편집·미리보기·저장합니다.
- **대화**: `@ChatGPT`, `@Gemini`, `@Grok`, `@Mistral` 멘션으로 일을 맡깁니다.
  멘션 없는 메시지는 켜진 에이전트 전원에게 방송되어 동시에 응답합니다.
  에이전트 카드를 누르면 남은 사용량 조회와 켜고 끄기가 됩니다.

## 데이터와 업데이트

작업, 대화, 프로젝트 파일은 모두 `data/` 폴더에 저장됩니다.
업데이트할 때는 실행 중인 서버를 종료한 뒤, 새 패키지의 파일 중 `data/` 폴더만
빼고 덮어쓰면 기록이 지워지지 않습니다. `data/` 폴더를 지우면 모든 기록이 사라집니다.

## 문제 해결

- 페이지가 안 열리면: 실행 창이 켜져 있는지, 주소가 http://127.0.0.1:8340 인지 확인하세요.
- 8340 포트 사용 중 오류: 그 포트를 쓰는 다른 프로그램을 종료한 뒤 다시 실행하세요.
- 에이전트 실행 실패: `3-AI-상태확인.bat`으로 설치·로그인을 먼저 확인하세요.
- 디자인 작업에서 Figma를 못 고친다고 하면: `4-Figma-연결하기.bat`으로
  Codex-Figma 연결을 마쳤는지, 디자인 탭에 Figma 파일 링크를 연결했는지 확인하세요.
