# AutoStockTrade 🚀

> AI 기반 자동 주식 매매 시스템  
> **한국투자증권 KIS API** + **Claude Sonnet 4.6** + **Spring Boot** + **React + Vite**

---

## 📐 아키텍처

```
┌─────────────────────────────────────────────────────┐
│                   Frontend (React + Vite)            │
│  Dashboard | Stocks | Trade | Portfolio | AI Chat   │
└─────────────────┬───────────────────────────────────┘
                  │ HTTP /api/**
┌─────────────────▼───────────────────────────────────┐
│              Backend (Spring Boot 2.7 / JDK 11)     │
│  StockController | TradeController | AiController   │
│                                                     │
│  ┌─────────────────┐  ┌──────────────────────────┐  │
│  │  KIS API Service │  │   Claude AI Service      │  │
│  │  (WebClient)     │  │   (WebClient)            │  │
│  └────────┬─────────┘  └──────────────────────────┘  │
└───────────┼─────────────────────────────────────────┘
            │
┌───────────▼─────────────────────────────────────────┐
│  한국투자증권 KIS OpenAPI    Anthropic Claude API    │
│  모의: openapivts.koreainvestment.com               │
│  실전: openapi.koreainvestment.com                  │
└─────────────────────────────────────────────────────┘
```

---

## 🗂 디렉토리 구조

```
AutoStockTrade/
├── backend/              # Spring Boot API 서버
│   ├── pom.xml
│   ├── SPEC.md           # 백엔드 스펙 정의서
│   └── src/
├── frontend/             # React + Vite 프론트엔드
│   ├── package.json
│   └── src/
├── mcp/                  # 로컬 MCP 서버
│   └── kis-mcp-server/
├── .cursor/
│   └── mcp.json          # Cursor MCP 설정
└── README.md
```

---

## ⚡ 빠른 시작

### 1. 환경변수 설정

**방법 1: 시스템 환경변수**
```powershell
$env:KIS_APP_KEY = "your-kis-app-key"
$env:KIS_APP_SECRET = "your-kis-app-secret"
$env:CLAUDE_API_KEY = "sk-ant-api03-..."
```

**방법 2: application-dev.yml 직접 수정**
```yaml
kis:
  app-key: "your-kis-app-key"
  app-secret: "your-kis-app-secret"
claude:
  api-key: "sk-ant-api03-..."
```

### 2. 백엔드 실행

```powershell
cd backend
mvn spring-boot:run
# → http://localhost:8080
# → H2 콘솔: http://localhost:8080/h2-console
```

### 3. 프론트엔드 실행

```powershell
cd frontend
npm install
npm run dev
# → http://localhost:5173
```

### 4. MCP 서버 실행 (선택)

```powershell
cd mcp/kis-mcp-server
npm install
```

`.cursor/mcp.json` 에 API 키 설정 후 Cursor 재시작

---

## 🔧 투자 모드 설정

| 프로파일 | 환경변수 | 투자 모드 |
|---------|---------|---------|
| `dev` | - | 🟡 **항상 모의투자** |
| `prod` | `KIS_INVESTMENT_TYPE=F` | 🟡 모의투자 |
| `prod` | `KIS_INVESTMENT_TYPE=T` | 🔴 **실전투자** |

> ⚠️ **실전투자 모드는 실제 자금이 사용됩니다. 주의하여 설정하세요.**

---

## 🛠 기술 스택

### 백엔드
- **Java 11** + **Spring Boot 2.7.18**
- **Spring Data JPA** + H2 (dev) / MySQL (prod)
- **Spring WebFlux** (WebClient - KIS/Claude API 호출)
- **Lombok**, **Maven**

### 프론트엔드
- **React 18** (JavaScript)
- **Vite 5** (빌드 도구)
- **Ant Design 5** (UI 컴포넌트)
- **Recharts** (차트)
- **React Router 6**, **Axios**, **Zustand**

### AI / 외부 API
- **Claude Sonnet 4.6** (Anthropic)
- **한국투자증권 KIS OpenAPI**
- **MCP (Model Context Protocol)** - 로컬 KIS MCP 서버

---

## 📋 API 키 발급

| 서비스 | URL |
|--------|-----|
| 한국투자증권 KIS | https://apiportal.koreainvestment.com |
| Anthropic Claude | https://console.anthropic.com |

---

## 📄 스펙 정의서

상세 API 스펙, 데이터 모델, 개발 가이드는 [`backend/SPEC.md`](./backend/SPEC.md) 를 참조하세요.

---

## 🚧 개발 로드맵

- [x] 기본 프로젝트 뼈대 (백엔드 + 프론트엔드)
- [x] KIS API 연동 (현재가 조회, 매매 주문)
- [x] Claude AI 채팅 및 매매 조언
- [x] 거래 이력 저장
- [x] MCP 서버 (Cursor IDE 연동)
- [ ] 포트폴리오 잔고 조회
- [ ] 실시간 주가 WebSocket
- [ ] 자동 매매 스케줄러
- [ ] AI 자동 매매 전략
- [ ] JWT 인증 (다중 사용자)

---

*개발 시 `backend/SPEC.md` 를 먼저 확인하여 전체 구조를 파악하고 개발을 이어가세요.*
