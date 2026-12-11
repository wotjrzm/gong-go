# 사이트별 검색 파라미터 메모

`조건.json`의 `sites.<site>`를 채울 때 참고한다. 조사일 2026-12-11. 화면/요청 구조가 바뀌면 갱신한다.

## 원티드 (`sites.wanted`)

- 목록 API (페이지 안에서 `page.fetch`, 로그인 불필요):
  `https://www.wanted.co.kr/api/chaos/navigation/v1/results?job_group_id=<그룹>&job_ids=<직무>&job_ids=<직무>&country=kr&job_sort=job.latest_order&years=<최소>&years=<최대>&locations=<지역>&limit=<n>&offset=<n>`
  - 응답 `{ data: [...], links: { next } }`. `next`가 null이면 끝.
  - `years=-1` → 경력 전체. `years=0&years=0` → 신입. `years=3&years=5` → 3~5년.
  - `locations=all` 전체, `seoul.all` 서울, `gyeonggi.all` 경기, 여러 개는 반복.
  - 목록 항목: `id, position, company.name, address.{location,district}, annual_from, annual_to(100 = 상한 없음), is_newbie`.
- 상세 API: `https://www.wanted.co.kr/api/chaos/jobs/v4/<id>/details` → `data.job.due_time`(`"2027-01-03T00:00:00"` 또는 null = 상시), `data.job.skill_tags`.
- 공고 URL: `https://www.wanted.co.kr/wd/<id>`
- 목록·상세에 등록일 정보가 없다 → 원티드 공고의 `postedAt`은 null.

### 직무 id (그룹 518 개발, 공고 수는 조사 당시)

| id | 직무 |
|---|---|
| 1634 | AI·머신러닝 엔지니어 (558) |
| 655 | 데이터 엔지니어 (284) |
| 1024 | 데이터 사이언티스트 (260) |
| 1025 | 빅데이터 엔지니어 (96) |
| 10805 | AI 에이전트 엔지니어 (85) |
| 10808 | AI 서비스 개발자 (39) |
| 1022 | BI 엔지니어 (11) |
| 10807 | AI 데이터 제작자 (5) |
| 872 | 서버 개발자 |
| 899 | 파이썬 개발자 |
| 674 | DevOps / 시스템 관리자 |

그룹 507 경영·비즈니스: `656` 데이터 분석가 (109).
다른 직군 전체 목록은 `https://www.wanted.co.kr/wdlist`의 `__NEXT_DATA__` 안 `tags.category[]`(그룹 id → `tags[{id,title,counts.job}]`)에 있다.
그룹이 다른 직무를 같이 고르면 그룹별로 `queries`를 나눈다.

### `조건.json` 예시

```json
"wanted": {
  "queries": [
    { "job_group_id": 518, "job_ids": [655, 1634] },
    { "job_group_id": 507, "job_ids": [656] }
  ],
  "years": [3, 5],
  "locations": ["seoul.all"]
}
```
