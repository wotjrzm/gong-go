# gong-go

원티드·사람인 채용 공고를 내 조건대로 모아서, 이미 지원했거나 포기한 공고를 빼고 날짜별 Markdown으로 정리하는 개인용 도구입니다.

## 준비

- ego lite(`ego-browser` 명령)가 설치되어 있어야 합니다. 따로 Node를 설치할 필요는 없고, ego-browser에 들어 있는 Node로 돌아갑니다.
- Claude Code 스킬 설치:

```powershell
.\scripts\install-skill.ps1
```

## 사용

Claude Code에서 `/gong-go`라고 입력하면 됩니다.

- **처음**: 분야 → 직무 설명 → 경력 → 지역 → 정렬 기준을 대화로 고르면 `data\조건.json`에 저장되고 바로 수집합니다.
- **그다음부터**: `/gong-go`만 입력하면 저장된 조건으로 수집하고, 요약과 결과 파일 링크를 보여 줍니다.
- **조건 바꾸기**: "gong-go 조건 바꿔줘".
- **표시 취소**: "토스 포기 취소".

결과는 `data\결과\공고_YYYY-MM-DD.md`에 날짜별로 쌓입니다.

## 지원·포기 표시

결과 md에서 공고마다 있는 `상태:` 줄 뒤에 `지원` 또는 `포기`라고 적어 두세요.

```markdown
### 데이터 엔지니어 — 토스 · 원티드
- 경력 3~5년 · 서울 강남구 · 마감 12/20 (D-9)
- id: wanted-234567 · [원티드](https://www.wanted.co.kr/wd/234567)
- 상태: 지원
```

다음 실행 때 표시를 읽어 `data\기록.json`에 남기고, 그 공고는 다시 나오지 않습니다. 결과 md를 지워도 기록은 남습니다.

한 번 실행할 때 두 사이트를 합쳐 최대 30건을 모읍니다. 사이트마다 15건씩 나누고, 한쪽이 덜 모으거나 실패하면 남은 몫을 다른 쪽이 가져갑니다.

## 터미널에서 직접 실행

```powershell
.\gong-go.ps1 fetch
```

```powershell
.\gong-go.ps1 test
```

## 개인 데이터

`data\` 폴더(조건, 지원 기록, 결과)는 `.gitignore`에 들어 있어 커밋되지 않습니다.

## 구조

- `src\collectors\` — 사이트별 수집기 (화면이 바뀌면 여기만 고치면 됩니다)
- `src\pipeline.mjs` — 표시 흡수 → 수집 → 중복 병합 → 걸러내기·정렬 → md 생성
- `skill\` — `/gong-go` 스킬, `skill\reference\sites.md`는 사이트별 파라미터 메모
