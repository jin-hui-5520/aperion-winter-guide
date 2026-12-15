# APERION LABS · 예비 고2 겨울방학 입시 가이드 (봉투 뷰어)

흰 배경 위 검정 봉투에서 PDF가 꺼내지고, 한 페이지씩 넘겨 보는 정적 사이트입니다.
빌드 과정이 없는 순수 HTML/CSS/JS라서 Vercel에 그대로 올리면 됩니다.

## Vercel 배포

### 방법 1: CLI (가장 빠름)
```bash
npx vercel --prod
```
처음 실행하면 로그인 후 몇 가지 질문이 나옵니다. 모두 기본값(Enter)으로 두면 되고,
Framework는 "Other", Build Command / Output Directory는 비워 두세요.

### 방법 2: GitHub 연동
이 폴더를 GitHub 저장소에 올리고 vercel.com/new 에서 Import → Framework Preset "Other" → Deploy.

## 배포 후 할 일
카카오톡 등에서 공유 미리보기가 잘 뜨도록 `index.html`의 `og:image`를 절대 주소로 바꾸세요.
```html
<meta property="og:image" content="https://<배포된-도메인>/og.jpg" />
```

## 파일 구성
- `index.html`, `style.css`, `app.js`: 페이지
- `pages/01~16.webp`: PDF 각 페이지 이미지
- `aperion-labs-winter-guide.pdf`: 원본 PDF ("PDF 저장" 버튼)
- `og.jpg`: 공유 미리보기 이미지
- `vercel.json`: 캐시 설정

## PDF를 바꾸려면
```bash
pdftoppm -r 180 -png 새파일.pdf p   # 페이지별 PNG 생성 후 webp로 변환해 pages/ 에 01.webp… 로 저장
```
페이지 수가 달라지면 `app.js` 맨 위의 `TOTAL` 값을 바꾸세요.
