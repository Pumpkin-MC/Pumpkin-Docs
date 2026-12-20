# Mob の AI とゴールシステム

Pumpkin は、コンピューター制御の Mob 向けに、モジュール式で優先度駆動の人工知能（AI）ゴールシステムを実装しています。これは [`crates/pumpkin/src/entity/ai/`](https://github.com/Pumpkin-MC/Pumpkin/tree/master/crates/pumpkin/src/entity/ai) と [`crates/pumpkin/src/entity/mob/`](https://github.com/Pumpkin-MC/Pumpkin/tree/master/crates/pumpkin/src/entity/mob) にあります。

---

## ゴールシステムのアーキテクチャ

Mob の挙動は、**ゴール** と呼ばれる独立したモジュール式のタスクに分解されます。各 Mob は **GoalSelector** を持ち、サーバーティックごとに評価されるゴールの順序付きコレクションを維持します。

### ゴールの優先度階層

ゴールには整数の優先度が割り当てられます（数値が小さいほど優先度が高い）。各ティック中に、優先度の高いアクションが優先度の低いバックグラウンドタスクを先取りします:

| 優先度 | ゴールの種類 | 評価条件 | 挙動 |
| :--- | :--- | :--- | :--- |
| **1（最高）** | `SwimGoal` | エンティティが水中にある | 水面へ泳ぎ出し、溺死を避けるために繰り返しジャンプします。 |
| **2** | `MeleeAttackGoal` | 視界または範囲内に有効な敵対ターゲットがいる | ターゲットのエンティティへ近づき、近接攻撃を実行します。 |
| **3** | `WanderAroundGoal` | アクティブな戦闘ターゲットがいない | 近くのランダムな移動可能なボクセルを選び、そこまで歩きます。 |
| **4（最低）** | `LookAtEntityGoal` | 観測半径内にプレイヤーまたは Mob がいる | 頭と体のピッチ／ヨーをターゲットのエンティティに向けます。 |

### 実行フロー

1. **評価**: 各ゲームティックで、`GoalSelector::tick()` が登録済みのゴールを優先度順に反復します。
2. **起動**: 非アクティブなゴールが `can_start()` を満たす場合、`start()` を介してアクティブ化されます。
3. **実行**: アクティブなゴールは `tick()` で毎ティックのロジックを実行します。
4. **先取りと終了**: `should_continue()` が `false` を返した場合、またはより優先度の高い相互排他的なゴールがアクティブ化された場合、`stop()` が呼ばれ、ゴールがリセットされます。

### `Goal` のライフサイクル

すべての AI 挙動は `Goal` トレイトを実装します:

```rust
pub trait Goal: Send + Sync {
    /// Evaluates preconditions to determine if this goal can activate.
    fn can_start(&self) -> bool;

    /// Called once when the goal transitions from inactive to active.
    fn start(&mut self) {}

    /// Evaluates whether the goal should continue executing on subsequent ticks.
    fn should_continue(&self) -> bool {
        self.can_start()
    }

    /// Executes the continuous behavior on each server tick.
    fn tick(&mut self) {}

    /// Called when the goal completes, fails, or is preempted by a higher priority goal.
    fn stop(&mut self) {}
}
```

---

## 標準の組み込みゴール

Pumpkin は `crates/pumpkin/src/entity/ai/` にバニラの標準的な AI 挙動を提供します:

| ゴール | 説明 | 対象 Mob |
| :--- | :--- | :--- |
| **`SwimGoal`** | 水中にいる間、溺死を防ぐために繰り返しジャンプします。 | ほぼすべての陸上 Mob |
| **`MeleeAttackGoal`** | 攻撃ターゲットへ近づき、届く範囲内で攻撃を実行します。 | ゾンビ、クモ、アイアンゴーレム |
| **`RangedAttackGoal`** | 距離を保ち、発射物（矢、雪玉）を撃ちます。 | スケルトン、ピリジャー、ブレイズ |
| **`FleeSunGoal`** | 日中、燃焼を防ぐために日陰や水を探します。 | ゾンビ、スケルトン |
| **`PanicGoal`** | ダメージを受けるとランダムな方向へ全力で走ります。 | 牛、豚、羊、鶏 |
| **`WanderAroundGoal`** | 待機中に近くのランダムな到達可能な座標を選択します。 | 受動的・中立的な Mob |
| **`LookAtEntityGoal`** | 知覚範囲内の近くのプレイヤーに顔を向けるため頭を回転させます。 | 村人、Mob |

---

## ナビゲーションと経路探索

Mob は Pumpkin の 3D グリッド経路探索を使ってブロックの世界を移動します:

1. **経路の計算**: Minecraft のブロック形状に最適化された A* アルゴリズムを使用して、Mob の現在地から対象座標までの経路を解決します。
2. **障害物の回避**:
   - 危険なブロック（溶岩、火、スイートベリーの茂み）を避けます。
   - Mob の落下しきい値より高い崖から歩いて落ちることを防ぎます。
   - 1 ブロックの障害物を越えるためのジャンプステップを計算します。
3. **ウェイポイント追従**: ナビゲーションエンジンは毎ティック Mob の速度ベクトルを更新し、ウェイポイントに沿ってエンティティを滑らかに誘導します。

---

## エンティティ属性システム

Mob の能力とステータスは [`crates/pumpkin/src/entity/attributes.rs`](https://github.com/Pumpkin-MC/Pumpkin/blob/master/crates/pumpkin/src/entity/attributes.rs) の **属性** システムによって規定されます:

```rust
use pumpkin_data::entity::attribute::EntityAttribute;

// Common vanilla attributes
EntityAttribute::GENERIC_MAX_HEALTH;          // Base hit points (e.g. 20.0 for Zombies)
EntityAttribute::GENERIC_MOVEMENT_SPEED;      // Base walking velocity (e.g. 0.23)
EntityAttribute::GENERIC_ATTACK_DAMAGE;       // Melee attack damage (e.g. 3.0)
EntityAttribute::GENERIC_FOLLOW_RANGE;        // Sensory detection range in blocks (e.g. 35.0)
EntityAttribute::GENERIC_KNOCKBACK_RESISTANCE; // Resistance against knockback (0.0 to 1.0)
```

### 修飾子
属性は加算または乗算の計算を伴う動的な修飾子をサポートします（例: 移動速度上昇のポーションによる速度ボーナス、防具の属性強化）。

---

## 成長可能・受動的エンティティ

受動的な動物（牛、羊、豚）は `Ageable` トレイトを実装します:

- **幼体状態**: より小さい衝突判定と大きすぎる頭で描画されます。
- **成長年齢**: `0` に向かって増加する負のティックタイマー。`0` に達すると、エンティティは大人に成長します。
- **繁殖クールダウン**: 成功した交配の間のクールダウンを記録する正のティックタイマー。
