# 도쿄 이직 노트

도쿄 IT 이직을 위한 개인용 기록장입니다. 1단계는 공고 카드, 전형 보드, 스카우트 로그를 다룹니다. 로그인은 없고, 데이터는 로컬 SQLite에 있습니다.

기준 사용자는 Spring Boot, Next.js, Vue, AWS를 다루는 한국인 풀스택 개발자입니다. 화면 문구는 한국어이고, 自社開発, SES, 受託, 住宅手当 같은 채용 용어는 일본어 그대로 둡니다.

## 요구 사항

- Node.js 22 이상
- npm

## 실행

```bash
cp .env.example .env
npm install
npx prisma migrate dev
npm run db:seed
npm run dev
```

브라우저에서 http://localhost:3000 을 엽니다. 휴대폰 폭에서도 하단 탭으로 홈, 공고, 보드, 스카우트를 오갈 수 있습니다.

`npm run db:seed` 는 데이터베이스가 비어 있을 때만 동작합니다. 예시 데이터는 회사명에 Example이 들어가고 메모에 가짜라고 적혀 있습니다. 다시 예시만 남기려면 `npm run db:reset` 을 실행하세요. 이 명령은 로컬 데이터베이스를 지우고 마이그레이션과 시드를 다시 적용합니다.

## 스크립트

| 명령 | 하는 일 |
| --- | --- |
| `npm run dev` | 개발 서버 |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | 적합도, 스카우트 기한, 목록 정렬 단위 테스트 |
| `npm run build` | Prisma 클라이언트 생성 후 프로덕션 빌드 |
| `npm run db:migrate` | 개발용 마이그레이션 |
| `npm run db:seed` | 가짜 예시 데이터 |
| `npm run db:reset` | 로컬 DB 초기화 후 시드 |

## 적합도

점수는 저장하지 않습니다. 공고를 열 때마다 [`src/config/fit-criteria.ts`](src/config/fit-criteria.ts) 기준으로 다시 계산하므로, 숫자를 고치면 다음 새로고침에 반영됩니다.

기본 배점 (100점):

| 항목 | 배점 | 충족 |
| --- | --- | --- |
| 연봉 | 30 | 상한이 500万円 이상. 450–499万円은 15점 |
| 원격 | 25 | 주 3–4일. 주 5일은 12점 |
| 회사 유형 | 25 | 自社開発. 受託과 기타는 10점. SES는 0점 |
| 住宅手当 | 10 | 있음만 가산. 미확인은 정보 없음 |
| 근무지 | 10 | `tokyo`, `도쿄`, `東京` 중 하나가 포함 |

목록에서 적합도, 회사 유형, 단계, 출처로 거르고 점수순으로 정렬할 수 있습니다.

스카우트는 답장이 없고 받은 지 3일을 넘기면 강조합니다. 기한은 [`src/config/scout.ts`](src/config/scout.ts)의 `staleAfterDays` 입니다.

## 데이터

Prisma 스키마가 기준입니다. 1단계에서 화면이 있는 모델은 `Posting`, `StageEvent`, `Scout` 입니다.

나중 단계를 위해 테이블만 만들어 둔 모델:

- `InboundMessage`: 이메일, 알림 수집
- `PostingUrlSnapshot`: 공고 URL 본문 보관
- `ResumeVersion`: 履歴書, 職務経歴書 버전
- `InterviewNote`: 면접 메모
- `TimelineEvent`: 비자, 입국, 이사 같은 날짜

통계는 별도 테이블 없이 공고와 스카우트에서 계산하면 됩니다.

SQLite 마이그레이션 SQL은 Postgres에 그대로 올리지 마세요. 호스팅 DB로 옮길 때는 `datasource`의 provider를 `postgresql`로 바꾸고 `DATABASE_URL`을 맞춘 뒤, 새 마이그레이션을 생성합니다. 스키마는 문자열, 정수, 불리언, 날짜, enum만 사용합니다.

## 비밀번호를 붙일 자리

1단계는 인증이 없습니다. 서버 액션은 모두 `src/lib/auth.ts`의 `requireUser()`를 호출합니다. 나중에 `APP_PASSWORD`를 읽고 세션 쿠키를 확인하도록 그 함수를 바꾸면 됩니다. 요청 앞단의 리다이렉트는 Next.js 16의 `src/proxy.ts`에 두면 됩니다.

그 확인을 넣기 전에 `APP_PASSWORD`를 설정하면 액션은 실패합니다. 보호되는 것처럼 보이지 않게 하기 위해서입니다.

## CI

풀 리퀘스트와 `main` 푸시에서 GitHub Actions가 lint, typecheck, test, production build를 실행합니다.
