# 專案開發規範 (跨平台 3D 動作遊戲：Steam / Android / iOS)

## 1. 核心技術棧與部署目標
- **前端與渲染引擎**：Vanilla JS (ES Modules) / Vite / Three.js。
- **跨平台封裝目標**：
  - PC / Mac (Steam)：透過 Tauri 或 Electron 打包，預留 Steamworks SDK 成就與手把介面。
  - 行動裝置 (Android / iOS)：透過 Capacitor 封裝，支援觸控與橫向全螢幕自適應。

## 2. 省 Token 與嚴格模組化原則
- **單檔行數上限**：任何單一 `.js` 檔案嚴格控制在 **250 行以內**，嚴禁將所有邏輯寫在 `main.js`。
- **目錄結構規範**：
  - `src/core/`：遊戲主迴圈、跨平台輸入管理 (`InputManager.js`)、雲端存檔介面 (`SaveManager.js`)。
  - `src/player/`：角色控制器、狀態機、攻擊判定 (Hitbox) 與動畫混合。
  - `src/vfx/`：程式化 GLSL 刀光、劍氣、震波與粒子系統 (`MeleeVFXSystem.js`)。
  - `src/world/`：3D 競技場地形、光照與批次環境物件 (`BattleArena.js`)。
  - `src/ui/`：自適應 HUD 血條、電腦按鍵提示與手機虛擬搖桿。
  - `public/models/`：存放外部載入的 `.glb` 3D 模型。
- **任務執行紀律**：每次任務僅建立或修改「指定檔案」，修改前先確認模組邊界，不更動無關的既有功能。

## 3. 3D 建模與 Three.js 效能紅線（手機優先標準）
- **模型格式與面數**：統一使用壓縮 `.glb` 格式；單一角色面數 `< 15,000 Tris`，單一場景可視總面數 `< 80,000 Tris`。
- **批次渲染與材質**：重複場景物件（柱子、碎石、草木）一律使用 `THREE.InstancedMesh` 降低 Draw Call；貼圖尺寸上限 `1024x1024`。
- **光影與特效**：全場景僅保留 **1 盞主方向光 (`DirectionalLight`)** 開啟陰影；戰鬥特效優先使用程式化 Shader 與粒子系統，並確保特效銷毀時正確呼叫 `dispose()` 釋放記憶體。

## 4. 跨平台操作與連動架構紅線
- **輸入控制解耦**：角色移動、閃避與攻擊必須透過統一的 `InputManager` 事件觸發，同時支援鍵盤滑鼠（WASD + 滑鼠）、遊戲手把，以及行動端觸控虛擬搖桿。
- **存檔與帳號介面化**：所有角色進度、裝備與貨幣讀寫必須封裝於 `SaveManager` 內，預留未來串接雲端資料庫（Supabase / Firebase）以實現 Steam / iOS / Android 三端同步的介面，禁止在業務邏輯中散落使用 `localStorage`。

## 5. 交付與驗收標準
- 每次修改程式碼後，必須檢查語法與模組路徑是否正確，並在回覆最後附上「瀏覽器畫面預期結果」與「測試按鍵 / 操作步驟」。
