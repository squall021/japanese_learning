# 日和 JLPT 參考詞庫

2026-12-15 整理。分級是社群參考，例句另有各自的難度。衍生資料以 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 提供，保留各上游署名及授權。此說明限於本詞庫資料。

- [OpenJLPT 固定版本與完整來源](https://github.com/evanclan/OpenJLPT/blob/0d1d3410bec90bd4098a7c72de820543cb4f707c/NOTICE.md) 的詞頭、假名、ID、詞性、Jonathan Waller 社群分級及部分例句。JMdict 為 Electronic Dictionary Research and Development Group（EDRDG）財產，依[授權條款](https://www.edrdg.org/edrdg/licence.html)使用。
- [Tomoshi (Y1Z) v2026-11-16](https://github.com/tomoshi-app/tomoshi-dict-data/releases/tag/v2026-11-16)，繁中衍生資料 © Y1Z，CC BY-SA 4.0。以 JMdict 識別碼比對，節錄 zh_defs_zhtw、word_relations_analysis_zhtw、verb_pairs_note_zhtw，精簡義項、調整同音詞、補譯、補充自他動詞搭配及本地課程對照。上游有模型輔助產生的內容。
- [Tatoeba 貢獻者](https://tatoeba.org/) 例句採 [CC BY 2.0 FR](https://creativecommons.org/licenses/by/2.0/fr/)，另取自 [Tatoeba 語料匯出](https://downloads.tatoeba.org/exports/per_language/)。可用每筆句子 ID 開啟 https://tatoeba.org/sentences/show/ 後接該 ID 查看作者及原句，介面亦有連結。選句、部分振假名補註、繁體轉換、部分英譯轉繁中試譯及編修均為本版調整。機器試譯經 [OPUS-MT en-zh](https://huggingface.co/Helsinki-NLP/opus-mt-en-zh) 本機處理，只供比對。日和另補短句與搭配。

## 欄位與維護

- index.js 依序為上游 ID、級別數字、日文、讀音、中文、詞性碼、共用課程卡 ID。分級專屬詞卡以 jlpt- 加上游 ID 識別。保留既有對照，改動前先處理舊收藏及排程。
- n1.js 至 n5.js 依序為上游 ID、日文例句或短語（含標音）、繁中、日文句 ID、中文句 ID、辨析或搭配、選填日和編譯標記。無日文 ID 為本地編寫。有日文 ID 且無中文 ID、無編譯標記為待校試譯。
- 2,768 項附日中來源，55 項附日文來源與本地編譯，448 項本地編寫，4,540 項機器試譯。先查同音詞、活用、語意與例句一致性，再逐級修訂。修訂外部例句的中文時需保留日文 ID 及適用的來源資訊。執行 npm test 驗證鍵值及備份。
