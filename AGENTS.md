# Project workflow

- The user requests recoverable checkpoints. Before a substantial change, inspect git status and preserve existing work, then create a unique annotated `checkpoint-YYYYMMDD-HHMM-description` tag at the current stable commit.
- Never overwrite a checkpoint, force-push shared history, or discard uncommitted user changes.
- Primary repository: `https://github.com/squall021/japanese_learning.git`, branch `main`. Hosting: GitHub Pages, deployed from `dist/` by `.github/workflows/pages.yml`.
- `.openai/hosting.json` retains the original Sites identity for recovery. Do not deploy to Sites unless the user requests that target.
- Validate with `npm run check` and `npm test` before publishing. Preserve KanjiVG attribution and the pinned source revision when working on stroke data.
- For user-authorized updates, push the checkpoint along with the change. Create annotated version tags for stable releases and record changes and verification.
- See `RESTORE.md` for restoration. Browser learning progress is separate from Git and must be exported through the app.

## 專案開發紀錄與交接規範

- 完成重要新功能、核心邏輯變更、重大 Bug 修正或架構調整後，依實際影響精簡更新下列文件。文案或版面等微調可略過本節的紀錄。
  - `PROJECT_HANDOFF.md` 記錄專案現況、待辦事項及已知問題。
  - `DECISIONS.md` 記錄重要技術決策、採用理由及影響。
  - `CHANGELOG.md` 記錄重大功能變更及修正。 發行細節沿用 `RELEASE-*.md`，重大變更在 `CHANGELOG.md` 簡列並連結。
- 只編輯受影響的段落，以實際程式、設定及驗證結果為準，並標明尚未驗證的事項。文件不得記錄密碼、API 金鑰、權杖、憑證或其他秘密。
- 維護上述三份繁體中文 Markdown。缺少且確有需要時，依程式、版本紀錄與可查證的測試建立基線，證據不足時標明待確認。既有詳細交接或驗收紀錄以連結導覽，只讀及修改與任務相關的段落，避免重複記錄、重寫全文與浪費 Token。
