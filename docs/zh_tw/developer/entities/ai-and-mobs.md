# 生物 AI 與目標系統

Pumpkin 將生物的 AI 行為拆分為獨立的目標，並按優先級排程。相關程式碼位於 [`crates/pumpkin-core/src/entity/ai/`](https://github.com/Pumpkin-MC/Pumpkin/tree/6f6321a824462476d958f854b29c11bf005e6993/crates/pumpkin-core/src/entity/ai) 和 [`crates/pumpkin-core/src/entity/mob/`](https://github.com/Pumpkin-MC/Pumpkin/tree/6f6321a824462476d958f854b29c11bf005e6993/crates/pumpkin-core/src/entity/mob)。

---

## 目標系統架構

每個獨立的行為任務稱為**目標（Goal）**。每種生物都有一個 **GoalSelector**，負責維護有序的目標集合，並在每個遊戲刻評估這些目標。

### 目標優先順序層次結構

每個目標都有一個整數優先級，數字越小，優先級越高。每個遊戲刻，高優先級任務都可以搶佔低優先級的背景任務。

| 優先順序 | 目標型別 | 評估條件 | 行為 |
| :--- | :--- | :--- | :--- |
| **1（最高）** | `SwimGoal` | 實體浸沒在水中 | 反覆跳躍以游到水面，避免溺水。 |
| **2** | `MeleeAttackGoal` | 視野/範圍內存在有效的敵對目標 | 向目標實體導航並執行近戰攻擊。 |
| **3** | `WanderAroundGoal` | 沒有活動的戰鬥目標 | 隨機選取附近一個可導航體素並走向它。 |
| **4（最低）** | `LookAtEntityGoal` | 觀察半徑內有玩家或生物 | 轉動頭部和身體，使其俯仰角/偏航角朝向目標實體。 |

### 執行流程

1. **評估**：在每個 tick，`GoalSelector::tick()` 按優先順序順序遍歷已註冊的目標。
2. **啟用**：如果未啟用的目標滿足 `can_start()`，則透過 `start()` 啟用它。
3. **執行**：已啟用的目標在 `tick()` 中執行每 tick 邏輯。
4. **搶佔與終止**：如果 `should_continue()` 返回 `false`，或者互斥的更高優先順序目標啟用，則會呼叫 `stop()` 並重置目標。

### `Goal` 生命週期

每個 AI 行為都實現 `Goal` trait：

```rust
pub trait Goal: Send + Sync {
    fn can_start(&mut self, _mob: &dyn Mob) -> bool { false }
    fn should_continue(&mut self, mob: &dyn Mob) -> bool {
        self.can_start(mob)
    }
    fn start(&mut self, _mob: &dyn Mob) {}
    fn tick(&mut self, _mob: &dyn Mob) {}
    fn stop(&mut self, _mob: &dyn Mob) {}
    // ...
}
```

---

## 標準內建目標

Pumpkin 在 `crates/pumpkin-core/src/entity/ai/` 中提供了標準的原版 AI 行為：

| 目標 | 說明 | 適用生物 |
| :--- | :--- | :--- |
| **`SwimGoal`** | 浸沒在水中時反覆跳躍，防止溺水。 | 幾乎所有陸地生物 |
| **`MeleeAttackGoal`** | 向攻擊目標導航，並在目標進入攻擊範圍後發動攻擊。 | 殭屍、蜘蛛、鐵傀儡 |
| **`RangedAttackGoal`** | 保持距離並發射彈射物（箭、雪球）。 | 骷髏、掠奪者、烈焰人 |
| **`FleeSunGoal`** | 白天尋找陰涼處或水源，防止燃燒。 | 殭屍、骷髏 |
| **`PanicGoal`** | 受到傷害時向隨機方向疾跑。 | 牛、豬、綿羊、雞 |
| **`WanderAroundGoal`** | 空閒時隨機選擇附近可到達的座標。 | 被動型與中立型生物 |
| **`LookAtEntityGoal`** | 轉動頭部，面向感知範圍內的附近玩家。 | 村民、生物 |

---

## 導航與路徑尋找

生物使用 Pumpkin 的 3D 網格尋路器在方塊世界中導航：

1. **路徑計算**：使用針對 Minecraft 方塊幾何結構最佳化的 A* 演算法，計算從生物起點到目標座標的路徑。
2. **障礙物規避**：
   - 避開危險方塊（熔岩、火、甜漿果叢）。
   - 防止從高於生物跌落閾值的邊緣走下去。
   - 計算越過 1 格高障礙物的跳躍步進。
3. **路徑點轉向**：導航引擎每 tick 更新生物的速度向量，使實體沿路徑點平滑移動。

---

## 實體屬性系統

生物的能力和數值由 [`crates/pumpkin-core/src/entity/attributes.rs`](https://github.com/Pumpkin-MC/Pumpkin/blob/6f6321a824462476d958f854b29c11bf005e6993/crates/pumpkin-core/src/entity/attributes.rs) 中的**屬性**系統控制：

```rust
use pumpkin_data::attributes::Attributes;

// 常見的原版屬性
Attributes::MAX_HEALTH;          // 基礎生命值（例如殭屍為 20.0）
Attributes::MOVEMENT_SPEED;      // 基礎行走速度（例如 0.23）
Attributes::ATTACK_DAMAGE;       // 近戰攻擊傷害（例如 3.0）
Attributes::FOLLOW_RANGE;        // 以方塊為單位的感知探測範圍（例如 35.0）
Attributes::KNOCKBACK_RESISTANCE; // 擊退抗性（0.0 到 1.0）
```

### 修飾符
屬性支援採用加法或乘法計算的動態修飾符（例如迅捷藥水提供的速度加成或盔甲屬性加成）。

---

## 可成長與被動型實體

被動型動物（牛、綿羊、豬）實現 `Ageable` trait：

- **幼年狀態**：使用更小的碰撞箱和比例更大的頭部進行渲染。
- **成長年齡**：一個向 `0` 遞增的負數 tick 計時器。達到 `0` 時，實體成長為成年個體。
- **繁殖冷卻**：一個正數 tick 計時器，用於追蹤成功繁殖後的冷卻時間。
