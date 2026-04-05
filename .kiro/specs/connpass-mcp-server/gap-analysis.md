# ギャップ分析レポート

## 分析対象
- **仕様**: `.kiro/specs/connpass-mcp-server/requirements.md`
- **既存コードベース**: `/home/akase244/repos/my-connpass-mcp-spec-kit`

---

## 1. 既存コードベースの現状調査

### ディレクトリ構成

```
my-connpass-mcp-spec-kit/
├── src/
│   ├── index.ts                        # MCPサーバーエントリポイント
│   ├── connpass-client.ts              # APIクライアント（7メソッド）
│   ├── types.ts                        # TypeScript型定義
│   ├── errors.ts                       # エラー分類・ハンドリング
│   ├── formatter.ts                    # 出力フォーマッター
│   └── tools/                          # MCPツールハンドラー（7ツール）
│       ├── search-events.ts
│       ├── get-user-attended-events.ts
│       ├── get-user-presenter-events.ts
│       ├── get-user-info.ts
│       ├── get-user-groups.ts
│       ├── search-groups.ts
│       └── get-event-presentations.ts
├── build/                              # コンパイル済みJS
├── specs/001-connpass-mcp-server/      # 旧仕様書群
├── package.json
└── tsconfig.json
```

### 技術スタック・依存関係

| 項目 | 内容 |
|------|------|
| 言語 | TypeScript 5.9.3（strict mode） |
| ランタイム | Node.js 18+（ESM、ES2022） |
| MCPフレームワーク | `@modelcontextprotocol/sdk ^1.26.0` |
| バリデーション | `zod ^3.25.76` |
| ビルド | `tsc`（source map + `.d.ts` 生成） |
| テスト | **なし（0%）** |

### 実装済みMCPツール（7本）

| ツール名 | 概要 | connpass API v2エンドポイント |
|----------|------|-------------------------------|
| `search_events` | キーワード・日付等でイベント検索 | `GET /events/` |
| `get_user_attended_events` | ユーザーの参加イベント履歴 | `GET /users/{nickname}/attended_events/` |
| `get_user_presenter_events` | ユーザーの登壇イベント履歴 | `GET /users/{nickname}/presenter_events/` |
| `get_user_info` | ユーザープロフィール情報 | `GET /users/` |
| `get_user_groups` | ユーザーのグループ一覧 | `GET /users/{nickname}/groups/` |
| `search_groups` | グループ検索 | `GET /groups/` |
| `get_event_presentations` | イベントの発表資料一覧 | `GET /events/{id}/presentations/` |

### 実装パターン・規約

- **ツール実装パターン**: Schema（Zod）→ Description → Handler の3層構造
- **エラーハンドリング**: `ConnpassApiError`クラス + 型ガード（4分類：認証・レート制限・ネットワーク・サーバー）
- **出力**: 日本語の人間可読テキスト（番号付きリスト形式）
- **API認証**: `X-API-Key` ヘッダー（`CONNPASS_API_KEY` 環境変数）
- **API**: connpass **API v2**（`https://connpass.com/api/v2`）を使用

---

## 2. 要件フィージビリティ分析

### 要件対資産マッピング

| 要件 | 対応する既存資産 | ギャップ分類 |
|------|----------------|-------------|
| **要件1: MCPプロトコル準拠** | `src/index.ts` — stdio transport、ツール一覧、サーバーメタデータ実装済み | ✅ 充足 |
| **要件2: `search_events` ツール** | `src/tools/search-events.ts` — キーワード・日付・グループID等対応済み | ⚠️ 制約あり（後述） |
| **要件3: `get_event` ツール（単一イベント詳細）** | **なし** — `get_event_presentations` は存在するが `get_event` は未実装 | ❌ Missing |
| **要件4: `search_groups` + グループ別イベント取得** | `src/tools/search-groups.ts` — グループ検索は実装済み、グループ別イベントは `search_events` のgroupパラメータで対応可能 | ⚠️ 部分充足 |
| **要件5: `get_user_events` ツール** | `get_user_attended_events` + `get_user_presenter_events` に分割実装済み | ⚠️ 仕様差異（後述） |
| **要件6: エラーハンドリング** | `src/errors.ts` — HTTP/ネットワーク/レート制限エラー分類実装済み、タイムアウト設定なし | ⚠️ 部分充足 |
| **要件7: 設定管理** | `CONNPASS_API_KEY` のみ環境変数対応。タイムアウト・ログレベル設定なし | ⚠️ Missing |
| **要件8: 入力バリデーション** | Zodスキーマで型・件数範囲チェック実装済み。日付フォーマット（YYYYMMDD）バリデーションは不完全 | ⚠️ 部分充足 |

### 重要な制約・相違点

#### ⚠️ API バージョン不一致
- **要件**: connpass API v1（`/api/v1/event/`）を仮定して記述
- **既存実装**: connpass API v2（`/api/v2`、APIキー認証必須）を使用
- **判断**: v2はv1の上位互換かつconnpassが現在推奨するAPIであり、**要件の記述をv2ベースに更新することを推奨**

#### ❌ `get_event` ツール（イベントID→詳細）が未実装
- connpass API v2に `GET /events/{id}/` エンドポイントが存在する（要リサーチ）
- 既存の `get_event_presentations` は資料一覧専用であり目的が異なる
- **Research Needed**: connpass v2 APIにイベント単一取得エンドポイントが存在するか確認が必要

#### ⚠️ `get_user_events` vs 分割ツール
- 要件は単一の `get_user_events` ツールを想定
- 既存実装は参加イベント・登壇イベント・グループ・プロフィールを4ツールに分割
- 分割設計の方がユーザー意図を明確に伝えられるという設計上の利点あり
- **設計フェーズで統合 vs 分割を検討すること**

#### ⚠️ タイムアウト・ログ設定が未実装
- `fetch` APIのデフォルトタイムアウト（無制限）を使用中
- デバッグログ（`LOG_LEVEL`/`DEBUG` 環境変数）未実装

#### ⚠️ 日付バリデーション
- Zodスキーマで `YYYYMMDD` 形式の正規表現チェックが実装されているか不明
- **Research Needed**: 実際の `search-events.ts` のZodスキーマを確認

---

## 3. 実装アプローチの選択肢

### Option A: 既存コードの拡張（推奨メイン戦略）

**対象**: `get_event` ツール追加、設定管理強化、入力バリデーション補完

**拡張が必要なファイル:**
- `src/connpass-client.ts` — `getEvent(id)` メソッド追加
- `src/index.ts` — 新ツール登録、環境変数による設定読み込み追加
- `src/tools/` — `get-event.ts` 新規作成
- `src/formatter.ts` — イベント単体詳細のフォーマット追加（任意）

**トレードオフ:**
- ✅ 既存の型・エラー・フォーマットパターンをそのまま流用可能
- ✅ コードベースの一貫性を維持
- ❌ `get_event` が対応するAPIエンドポイントの存在確認が必要
- ❌ 設定管理の追加でindex.tsが複雑化する可能性

### Option B: 新コンポーネントの作成

**対象**: 設定管理モジュール、テストスイート

**新規作成が必要なファイル:**
- `src/config.ts` — 環境変数・設定の一元管理モジュール
- `src/tools/get-event.ts` — イベント詳細取得ツール
- `test/` — ツール・フォーマッター・クライアントのユニットテスト

**トレードオフ:**
- ✅ 設定管理の責任分離（Single Responsibility）
- ✅ テストが独立して追加可能
- ❌ ファイル数が増加
- ❌ 既存コードへの統合設計が必要

### Option C: ハイブリッドアプローチ（推奨）

**フェーズ1（コア機能補完）:**
- `src/config.ts` 新規作成（設定管理の分離）
- `src/connpass-client.ts` に `getEvent()` 追加
- `src/tools/get-event.ts` 新規作成
- `src/index.ts` の設定読み込み部分を `config.ts` へ移譲

**フェーズ2（品質向上）:**
- `test/` 配下にユニットテスト追加
- `.env.example` 作成
- `README.md` 作成

**トレードオフ:**
- ✅ フェーズ1で要件を最小コストで充足
- ✅ フェーズ2で品質・開発者体験を向上
- ✅ 段階的に実装可能
- ❌ 2フェーズの計画が必要

---

## 4. 実装複雑度・リスク評価

| 要件 | 努力 | リスク | 根拠 |
|------|------|--------|------|
| 要件1（MCP準拠） | S | Low | 実装済み、変更不要 |
| 要件2（search_events） | S | Low | 実装済み、APIパラメータ調整のみ |
| 要件3（get_event） | S | Medium | APIエンドポイント存在確認が必要（Research Needed） |
| 要件4（search_groups） | S | Low | 実装済み、グループ別イベント絞り込みは search_events で代替可能 |
| 要件5（get_user_events） | S | Low | 分割済みツールをそのまま活用（要件調整推奨） |
| 要件6（エラーハンドリング） | S | Low | 基盤実装済み、タイムアウト設定追加のみ |
| 要件7（設定管理） | S | Low | 環境変数読み込みを config.ts に整理するだけ |
| 要件8（入力バリデーション） | S | Low | Zodスキーマ追記のみ |
| テスト追加（品質向上） | M | Low | 既存パターンに沿ってテスト作成 |

**総合評価:**
- **努力**: S〜M（既存実装が高品質なため実質的な不足は少ない）
- **リスク**: Medium（`get_event` APIエンドポイントの確認が必要）

---

## 5. 設計フェーズへの引き継ぎ事項

### Research Needed（設計フェーズで調査すること）

1. **connpass API v2 の `GET /events/{id}/` エンドポイントの存在確認**
   - 単一イベント詳細取得が可能か、またはリストAPIでIDフィルタするか
2. **connpass API v2 のレート制限仕様**
   - 1分あたりのリクエスト上限数
3. **`fetch` API での AbortController によるタイムアウト実装方法**
   - Node.js 18+ のネイティブ fetch でのタイムアウト制御

### 設計フェーズでの推奨決定事項

1. **`get_user_events` vs 分割ツール**: 要件を既存の分割ツール設計（4ツール）に合わせるか、統合するか
2. **`get_event` の実装戦略**: 単一エンドポイント vs リスト検索のIDフィルタ
3. **設定管理**: `src/config.ts` の新規作成 vs `index.ts` 内でのインライン管理
4. **テスト方針**: vitest / jest どちらを採用するか

---

## 6. 総括

**既存コードベースの評価**: 高品質。MCPプロトコル準拠・API統合・エラーハンドリング・型安全性のコア要件はほぼ充足しており、ゼロから実装する必要はない。

**主な不足点**:
1. `get_event`（イベント単体詳細取得）ツールが存在しない
2. タイムアウト設定・デバッグログ等の設定管理が不完全
3. テストが皆無（品質保証の観点でリスク）
4. `.env.example` / `README.md` がなく開発者体験が低い

**推奨アプローチ**: **Option C（ハイブリッド）**
- 既存の優れた実装パターンを活かしつつ、`get_event` ツールと設定管理モジュールを最小コストで追加する。テストは次フェーズで整備する。
