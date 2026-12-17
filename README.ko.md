# DreamCatcher Holo · 수면 지도 (Sleep Atlas)

**웹 앱 바로 열기**　[中文](https://maria0413.github.io/DreamCatcher-Holo-sleep_health/#zh) · [English](https://maria0413.github.io/DreamCatcher-Holo-sleep_health/#en) · [한국어](https://maria0413.github.io/DreamCatcher-Holo-sleep_health/#ko)

[中文](README.md) · [English](README.en.md) · [2023년 첫 README](docs/README-2023.md) · [변경 이력](CHANGELOG.md) · [모바일 화면](docs/mobile-ko.png)

## [내 수면 · 개인 기록 가져오기](https://maria0413.github.io/DreamCatcher-Holo-sleep_health/#ko-my)

1. iPhone 건강 앱에서 ‘수면’을 검색해 실제 수면 시간을 확인하세요. [Apple Watch](https://support.apple.com/ko-kr/108906)로 측정하거나 기상일과 수면 시간을 직접 입력할 수 있습니다. 시각만 입력하면 추정치로 표시됩니다.
2. 건강 앱의 프로필 → [모든 건강 데이터 내보내기](https://support.apple.com/ko-kr/guide/iphone/iph5ede58c3d/ios) → 파일에 저장 → 나의 iPhone을 선택하세요. 민감한 정보가 포함된 파일이므로 공유하지 마세요. ‘내 수면’에서 ZIP 또는 압축을 푼 기본 XML(CDA 제외)을 선택하고 출처, 날짜, 교체 건수를 확인한 후 가져오세요. 자동 동기화되지 않습니다.
3. 마지막 기상일 기준 7일, 14일, 30일의 평균, 중앙값, 최단 및 최장 수면 시간을 확인하세요. 최근 7일과 직전 7일에 각각 기록이 3일 이상일 때만 평균 차이를 계산합니다. 추정치는 표시 후 포함하며 기록이 없는 날은 제외합니다. 같은 날짜는 새 기록으로 교체합니다.
4. 현재 페이지의 메모리에서만 처리하고 업로드하거나 자동 저장하지 않습니다. 페이지를 닫거나 새로고침하기 전, 또는 휴대폰에서 페이지가 종료되기 전에 CSV로 저장하세요. [모바일 화면](docs/diary-start.png) · [합성 기록 분석 예시](docs/diary-demo.png)

Apple 출처는 하나만 선택합니다. 중복 수면은 합치고 깨어 있던 시간은 뺍니다. 침대에만 있던 시간은 제외합니다. 간격이 90분 이하인 구간은 마지막 기상일로 묶되 공백은 합산하지 않습니다. 낮잠은 포함하며 시각은 가장 긴 구간을 표시하므로 건강 앱과 차이가 날 수 있습니다. CSV는 `sleep_date,sleep_minutes` 열에 하루 한 줄씩 입력합니다. 예: `2025-03-02,450`.

## 예시 데이터

**수면 기록이 374건인데 산점도에는 왜 점이 103개만 보일까요?** 나이와 수면 시간이 같으면 여러 기록이 한 점에 겹치기 때문입니다. 수면 지도는 각 점을 선택해 그 안에 몇 건의 기록이 있는지 확인하고, 연령대와 성별에 따라 수면 패턴을 비교할 수 있는 웹 앱입니다.

![수면 지도 한국어 화면에서 연령별 수면 시간과 각 좌표의 기록 수를 보여 주는 버블 차트](docs/atlas-ko.png)

**오프라인에서 사용하기**  
[index.html](index.html)을 내려받아 브라우저로 열고 오른쪽 위에서 **한국어**를 선택하세요. 파일 주소 끝에 `#ko`를 붙여도 한국어로 열립니다. 한국어, 중국어, 영어를 지원하며 데이터와 원본 차트가 파일에 들어 있어 인터넷 연결이나 별도 설치 없이 사용할 수 있습니다.

## 2023년의 분석 노트에서 2026년의 웹 앱까지

| 시기 | 설계 질문 | 구현 내용 |
| --- | --- | --- |
| [2023년 11월 · 첫 버전](https://github.com/Maria0413/DreamCatcher-Holo-sleep_health/commit/60d72b6c690f970f77fdfe77021f360202af6438) | 수면 데이터의 특징을 어떤 차트로 보여 줄 수 있을까? | [Jupyter 노트북](20231119.ipynb)에서 pandas로 열 이름과 범주 값을 정리하고, Seaborn으로 산점도 두 개와 군집 히트맵을 그렸습니다. pyecharts로 만든 생키 다이어그램에서는 총 수면 시간에 따라 연결선의 굵기를 정했습니다. |
| 2026년 12월 · 웹 앱 | 겹친 기록을 어떻게 드러내고, 서로 다른 집단을 같은 기준으로 비교할 수 있을까? | Python으로 데이터를 검증해 HTML 파일에 담았습니다. 브라우저에서는 JavaScript로 필터를 바꿀 때마다 통계값을 다시 계산하고 SVG 차트 세 개를 갱신합니다. 수달과 손글씨 제목, 다이어리 아이콘은 SVG로 직접 그렸습니다. 키보드로 차트를 탐색하고 필터링한 데이터를 CSV로 저장할 수 있습니다. |

2026년 버전은 Maria의 원작을 바탕으로 만들었습니다. 화면 설계, 개발, 문서 작성과 테스트에 Codex의 도움을 받았습니다. 원본 노트북과 JPG 세 장은 그대로 두고, 첫 README는 별도로 보관했습니다.

## 직접 확인할 수 있는 세 가지 변화

1. **원의 넓이로 겹친 기록 수를 표시합니다.** 수면 시간 분포에서 37세, 7.2시간에 해당하는 원을 선택해 보세요. [원래 산점도](WechatIMG43.jpg)에서 한 점으로 보이던 기록이 13건입니다. 원 안의 색은 성별 구성비를 나타냅니다.
2. **필터를 바꿔도 지표의 위치는 유지합니다.** [기존 히트맵](WechatIMG44.jpg)은 군집 분석 결과에 따라 지표를 정렬했습니다. [새 히트맵](docs/correlations.png)은 일곱 지표의 순서를 고정하고, 선택한 집단의 피어슨 상관계수를 다시 계산합니다. 전체 합성 데이터에서 수면 시간과 스트레스 수준의 상관계수는 약 −0.81입니다. 이 값만으로 인과관계를 판단할 수는 없습니다.
3. **연결선의 굵기가 무엇을 뜻하는지 선택할 수 있습니다.** [기존 생키 다이어그램](WechatIMG45.jpg)은 수면 시간을 합산했습니다. [새 차트](docs/flows.png)는 기본값으로 기록 수를 보여 줍니다. BMI가 `Normal`이고 수면 장애 항목이 `해당 없음`(`None`)인 연결선을 선택한 뒤 단위를 바꿔 보세요. 같은 연결선이 기록 수로는 183건, 총 수면 시간으로는 1,354.1시간을 나타냅니다.

## 데이터 출처와 해석 범위

Laksika Tharmalingam이 예시용으로 만든 합성 데이터 [Sleep Health and Lifestyle Dataset v2](https://www.kaggle.com/datasets/uom190346a/sleep-health-and-lifestyle-dataset/versions/2)를 사용했습니다. 데이터는 [CC0](https://creativecommons.org/publicdomain/zero/1.0/)로 공개돼 있습니다. [CSV 파일](data/Sleep_health_and_lifestyle_dataset.csv)에는 374건의 기록과 13개 열이 있으며, 화면과 내보내기 기능에는 이 중 10개 열을 사용합니다.

- 2023년 저장소에는 분석에 사용한 CSV가 없었습니다. 새로 확보한 CSV를 노트북에 남아 있는 생키 다이어그램의 출력값과 한 행씩 대조했습니다. 374건 모두 BMI 범주, 수면 장애 항목, 수면 시간이 일치했습니다. 나머지 항목은 v2에서 가져왔으며 당시 파일과 모두 일치하는지는 확인할 수 없습니다.
- 원본의 `Normal`과 `Normal Weight`는 별개 범주로 유지했습니다. 새 버전에서는 CSV의 `None`을 그대로 사용합니다. 기존 노트북은 결측값도 `None`으로 채웠기 때문에 당시 출력값만으로는 어느 항목이 비어 있었는지 알 수 없습니다.
- 50~59세 기록 96건은 모두 여성으로 표시돼 있습니다. 이 연령대에서 남성을 선택하면 결과가 비어 있는 이유입니다. 합성 데이터로 개인의 건강 상태를 판단할 수는 없습니다.
- 온라인과 오프라인에서 데이터를 탐색할 수 있습니다. 자동 수면 기록, 기기 연동, 트리맵은 구현하지 않았으며 사용자 대상 효과 평가도 진행하지 않았습니다.

## 빌드와 테스트

[src](src/)의 HTML, CSS, JavaScript를 수정한 뒤 프로젝트 최상위 폴더에서 다음 명령을 실행하세요. 빌드에는 Python 3.9 이상의 표준 라이브러리만 필요합니다.

```sh
python3 build.py
python3 -m unittest discover -s tests -v
```

[빌드 스크립트](build.py)는 노트북과 CSV의 SHA-256 해시를 확인하고 374개 행의 순서와 세 항목의 값을 대조한 뒤 독립 실행형 `index.html`을 생성합니다. 기존 노트북의 코드를 실행하지 않고 저장된 출력값을 읽습니다.

Node.js, Playwright, Chrome이 설치돼 있으면 `node tests/browser.cjs`로 [브라우저 테스트](tests/browser.cjs)를 실행할 수 있습니다. 화면 너비 5종, 언어 전환, 필터 조합 12가지, 연결선 단위 전환, 키보드 선택, CSV 다운로드를 확인합니다.


개인 기록 기능은 합성 파일로만 테스트했습니다. Node.js 22+ · Chrome · Playwright

```sh
node tests/apple.cjs
node tests/personal-data.cjs
node tests/diary.cjs
```
