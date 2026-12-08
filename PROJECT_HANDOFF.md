# 日語學習網站 Hiyori｜接手摘要

盤點日期：2026-12-08（台灣時間）。

## 現況與入口

- **v1.24.0** 更新今日學習首頁，新增句型與助詞搜尋、生活短讀。14 組自動檢查及桌面、手機寬度預覽通過。實體手機與日文語音品質尚待實測。 [版本紀錄](RELEASE-v1.24.0.md) · [課程索引](../COURSE_INDEX.md)
- [dist/index.html](dist/index.html) 為網站入口，GitHub Pages 工作流程發布 `dist/`。
- `npm start` 啟動本機預覽，`npm run check` 檢查語法，`npm test` 執行 14 組測試。使用說明見 [README](README.md)；版本與回復方式見 [RESTORE](RESTORE.md)。

## 接手優先事項

- 修改前確認 `git status`，依 [專案規則](AGENTS.md) 保存既有改動、使用唯一儲存點。任何教材或進度流程變更，重測跨課連結、舊備份匯入、複習及多分頁操作。
- 在「我的學習」匯出學習紀錄後才遷移網址或瀏覽器。接手時保留 KanjiVG 來源標示，優先確認現場日文語音可用。
