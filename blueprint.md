# Newspaper Blog Project Blueprint

## 프로젝트 개요
AI 기반의 현대적 신문사/블로그 플랫폼인 "The Modern Times"의 관리 및 운영 시스템입니다. 실시간 글로벌 트렌드를 분석하고, Gemini AI를 활용하여 기사 초안을 작성하며, Firebase Firestore를 통해 콘텐츠를 관리합니다.

## 시스템 아키텍처
- **Backend**: Node.js Express (Port 8080)
  - **API Proxy**: NewsAPI, NYT API, Google Gemini API 호출 대행 (CORS 및 브라우저 제한 해결)
  - **Static Server**: HTML, CSS, JS 파일 서빙
- **Frontend**: Vanilla JS, Web Components, Firebase SDK (Compat mode)
- **Database**: Firebase Firestore (기사 및 설정 관리)

## 주요 기능 및 상태 (2026-03-18 업데이트)

### 1. 관리자 대시보드 (Admin Dashboard)
- **기사 작성 (Editor)**: 
  - [완료] 제목 입력 및 카테고리 선택
  - [완료] Gemini AI를 통한 국문 기사 초안 자동 생성 (요약, 본문, 기자명 포함)
  - [완료] 기사 미리보기 (Preview) 모달
  - [완료] Firestore 즉시 발행 (Publish)
- **글로벌 트렌드 (Trending)**:
  - [완료] **The New York Times(NYT) Top Stories API** 연동을 통한 실시간 뉴스 수집
  - [완료] 카테고리별 뉴스 필터링 (World, Business, Tech, Fashion 등)
  - [완료] 수집된 뉴스에서 바로 초안(Draft)으로 가져오기 기능
  - [완료] API 에러 핸들링 및 재시도(Retry) 기능 구현
- **콘텐츠 관리 (Published)**:
  - [완료] 발행된 기사 목록 실시간 조회
  - [완료] 기사 삭제 기능
- **설정 (Settings)**:
  - [완료] API 키(NewsAPI, NYT, Gemini 등)를 **Firebase Firestore**(`settings/global_config`)에 영구 저장
  - [완료] 클라우드 동기화를 통해 브라우저나 기기에 상관없이 설정값 유지

### 2. 사용자 페이지 (Main Site)
- **기사 목록**: Firestore에서 기사를 실시간으로 불러와 메인 화면 및 카테고리 섹션에 표시
- **테마 설정**: 라이트/다크 모드 지원

## 오늘의 작업 내역 (2026-03-18)
1. **서버 안정화**: 백그라운드 프로세스 관리 및 8080 포트 정상화.
2. **저장 방식 혁신**: API 키 저장소를 LocalStorage에서 Firestore로 이전하여 영속성 확보.
3. **트렌드 소스 전환**: NewsAPI에서 **The New York Times API**로 실시간 뉴스 피드 소스 변경.
4. **프록시 서버 강화**: 브라우저 도메인 제한 우회를 위한 `/api/news` 프록시 로직 고도화 (Header/URL 인증 지원).
5. **UI/UX 개선**: 트렌드 로딩 상태 표시, 에러 발생 시 재시도 버튼 및 상세 안내 메시지 추가.

## 향후 과제
- Firestore 보안 규칙(Security Rules) 강화 및 색인(Index) 최적화
- AI 이미지 생성 기능 추가 고려
- 사용자 로그인(Admin Auth) 기능 추가

## 개발 서버 실행 방법
```bash
pkill -f "node server.js" || true
PORT=8080 node server.js > server.log 2>&1 &
```
접속 주소: IDX Web Preview 주소 (8080 포트)
