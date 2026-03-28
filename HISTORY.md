# Project History & Design Evolution

## 📅 2026-03-22: The Modern Times 4단계 대규모 업그레이드 완료

오늘 "The Modern Times" 플랫폼은 단순한 뉴스 사이트를 넘어, **AI 자율 운영 미디어 시스템**으로 완전히 진화했습니다. 1번부터 4번까지의 업그레이드 계획을 차례대로 설계하고 구현을 완료했습니다.

---

### 🚀 Phase 1: AI 기반 시각적 이미지 생성 (Visual AI)
- **설계 요약**: Gemini AI가 기사 요약을 분석하여 최적의 영문 시각적 묘사(Visual Prompt)를 생성하고, 이를 기반으로 고품질 이미지를 자동 매칭하는 시스템입니다.
- **주요 구현**:
  - `worker.js`: `/api/generate` 엔드포인트에 `image_prompt` 모드 추가.
  - `admin.js`: 기사 생성 시 이미지 프롬프트 추출 및 `loremflickr` 매칭 로직 통합.
  - `main.js`: `NewsArticle` 컴포넌트 디자인 개선 (Hover 효과, Lazy Loading, 16:9 Aspect Ratio).
- **결과**: 기사의 전문성이 시각적으로 완성되었으며, 모든 기사에 AI 최적화 이미지가 포함됩니다.

### 🚀 Phase 2: 뉴스 수집 및 발행 완전 자동화 (Full Automation)
- **설계 요약**: 관리자의 개입 없이 정해진 시간마다 AI가 스스로 뉴스를 수집하고 기사를 발행하는 "자율 운영" 시스템입니다.
- **주요 구현**:
  - `wrangler.toml`: `cron_triggers = ["0 * * * *"]` 설정 (매시간 정각 실행).
  - `worker.js`: `scheduled` 이벤트 핸들러 구현 (NYT API 뉴스 수집 -> Gemini 기사/이미지 생성 -> Firestore DB 저장 파이프라인).
- **결과**: 24시간 내내 신선한 뉴스가 자동으로 발행되는 시스템을 구축했습니다.

### 🚀 Phase 3: 관리자 보안 강화 (Admin Authentication)
- **설계 요약**: 누구나 관리자 페이지에 접속하는 것을 방지하기 위해 Firebase Auth 기반의 인증 시스템을 도입했습니다.
- **주요 구현**:
  - `admin.html`: 로그인 오버레이 UI 추가 및 대시보드 보호용 Wrapper 적용.
  - `admin.js`: `onAuthStateChanged`를 통한 상태 감시 및 `handleLogin` 로직 추가.
- **결과**: API 키 및 기사 관리 기능이 승인된 사용자(Admin)에게만 안전하게 공개됩니다.

### 🚀 Phase 4: 에지 캐싱 및 성능 최적화 (Edge Caching)
- **설계 요약**: Firestore DB 호출을 최소화하고 전 세계 어디서든 0.1초 로딩 속도를 구현하기 위해 Cloudflare KV 캐시를 도입했습니다.
- **주요 구현**:
  - `wrangler.toml`: `MODERN_TIMES_KV` 네임스페이스 바인딩.
  - `worker.js`: `/api/articles` 엔드포인트(KV 캐시 우선 조회) 및 `refreshArticlesCache` 헬퍼 함수 구현.
  - `main.js`: Firebase SDK 직접 호출 방식에서 Worker API 호출 방식으로 전환.
- **결과**: 로딩 성능이 비약적으로 향상되었으며, DB 읽기 비용을 획기적으로 절감했습니다.

---

## 📅 2026-03-24: 로컬 테스트 환경 구축 및 API 호환성 확보

오늘 "The Modern Times" 프로젝트의 로컬 개발 및 테스트 환경을 완벽하게 구축하고, 주요 API 연동 이슈를 해결했습니다.

### 🛠 주요 진행 내용:
1. **Safe API Server (Express) 구축**: Wrangler의 포트 충돌 이슈를 우회하기 위해 `server.js`를 강화하여 로컬 개발 서버로 활용했습니다. Firestore Admin SDK와 API 프록시 로직을 통합했습니다.
2. **관리자 로그인 우회 기능 (Bypass)**: Firebase Auth 설정 전에도 로컬에서 즉시 대시보드를 테스트할 수 있도록 `bypassLogin` 기능을 추가했습니다.
3. **Gemini API 호환성 해결**: `v1`에서 `v1beta`로 엔드포인트를 조정하고, 모델을 `gemini-pro`로 전환하여 `gemini-1.5-flash` 미지원 환경에서도 안정적으로 동작하게 했습니다.
4. **API 상태 체크 자동화**: 설정 탭에서 각 API 키(NYT, Gemini 등)의 연결 상태를 실시간으로 확인하고 ✅/❌로 표시하는 기능을 구현했습니다.
5. **라우팅 최적화**: 프론트엔드가 8080 포트의 로컬 서버와 원활하게 통신하도록 `admin.js`의 API 베이스 URL 로직을 수정했습니다.

### 📌 현재 상태:
- `node server.js` 실행 시 `http://localhost:8080`에서 전체 기능을 테스트할 수 있습니다.
- 관리자 페이지는 "테스트 계정 즉시 접속" 버튼을 통해 바로 진입 가능합니다.
- AI 기사 생성 및 이미지 매칭 기능이 정상 동작함을 확인했습니다.
