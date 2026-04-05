# リサーチ・設計決定ログ

---
**目的**: 設計フェーズにおける調査記録・アーキテクチャ評価・設計判断の根拠を残す。

---

## サマリー

- **フィーチャー**: `connpass-mcp-server`
- **ディスカバリースコープ**: Extension（既存高品質実装の拡張）
- **主要発見事項**:
  - connpass API v2に単一イベント取得専用エンドポイントは存在せず、`GET /events/?event_id=N` でIDフィルタリングするのが正式な設計
  - 既存実装はコア要件の約85%を充足しており、主なギャップは `get_event` ツールと設定管理の欠如
  - MCP SDK（@modelcontextprotocol/sdk ^1.26.0）のツール実装パターンはZodスキーマ + ハンドラー関数の分離が推奨されており既存実装がこれに準拠
  - connpass API v2のレート制限は **100リクエスト/60秒**（Microsoft Power Platform コネクター仕様より確認）

---

## リサーチログ

### Topic 1: connpass API v2 イベント単一取得エンドポイント

- **Context**: 要件3（get_event ツール）実装のためAPIエンドポイントの存在確認が必要
- **Sources Consulted**:
  - Microsoft Power Platform connpass コネクター: https://learn.microsoft.com/en-us/connectors/connpassip/
  - Qiita記事: 「環境の変化と戦う②(connpass API v2編)」https://qiita.com/kitazaki/items/80ca996089b979102b4e
  - Zenn記事: 「使いやすくなったconnpassのAPI」https://zenn.dev/esusaki/articles/2b03fcbec86b1e
- **Findings**:
  - `GET /events/` の `event_id` パラメータで特定IDのイベントを取得するのが正式設計（複数指定可）
  - `GET /events/{id}/` 形式の単一リソースエンドポイントは確認できなかった
  - `event_id` パラメータは配列指定可能
  - 返却形式は通常の `PaginatedResponse<Event>` と同一
- **Implications**:
  - `get_event` ツールは既存の `searchEvents()` クライアント関数を `event_id` フィルタで呼び出すことで実装可能
  - 新しい HTTP クライアントメソッドは不要。既存の `request()` 共通関数を流用する

### Topic 2: connpass API v2 レート制限

- **Context**: 要件6（エラーハンドリング）のレート制限対応の詳細確認
- **Sources Consulted**: Microsoft Power Platform コネクター仕様
- **Findings**:
  - 100リクエスト / 60秒 が公式コネクターの閾値
  - HTTP 429 Too Many Requests が返却される
- **Implications**:
  - 既存の `isRateLimitError()` / `getErrorMessage()` でカバー済み
  - クライアントサイドのレート制限トラッキングは設計スコープ外（実装で判断）

### Topic 3: MCP TypeScript SDK ツール実装パターン

- **Context**: 既存実装パターンとSDK推奨事項の整合確認
- **Sources Consulted**:
  - MCP公式ドキュメント: https://modelcontextprotocol.io/docs/develop/build-server
  - @modelcontextprotocol/sdk npm: https://www.npmjs.com/package/@modelcontextprotocol/sdk
- **Findings**:
  - SDKはZod v3.25+を内部でZod v4に変換しており下位互換を維持
  - StdioServerTransport の場合 `console.log` は**禁止**（JSON-RPCメッセージを汚染）、`console.error` (stderr) のみ使用可
  - `server.tool(name, description, schema.shape, handler)` が推奨パターン（既存実装と一致）
- **Implications**:
  - ログ出力は必ず `console.error` (stderr) 経由で行う
  - 既存実装のパターンはSDK推奨に準拠している

### Topic 4: Node.js fetch AbortController タイムアウト

- **Context**: 要件6・7（タイムアウト設定）の実装方法調査
- **Sources Consulted**: Node.js 18+ 公式fetch仕様
- **Findings**:
  - `AbortController` + `signal: controller.signal` で fetch にタイムアウト設定可能
  - `AbortSignal.timeout(ms)` (Node 18+) でより簡潔に書ける
  - タイムアウト時は `AbortError` が throw される
- **Implications**:
  - `request()` 関数の `fetch` 呼び出しに `signal: AbortSignal.timeout(timeoutMs)` を追加
  - `ConnpassApiError` のキャッチ部分で `AbortError` を判定して適切なエラーメッセージを返す

---

## アーキテクチャパターン評価

| オプション | 説明 | 強み | リスク・制限 | 備考 |
|-----------|------|------|------------|------|
| A: 既存コンポーネント拡張のみ | index.ts に設定読み込みを追加、connpass-client.ts に getEvent を追加 | 変更最小 | index.ts が肥大化、テスト困難 | 小規模変更に適切 |
| B: 新コンポーネント作成のみ | config.ts, get-event.ts を全て新規作成 | 責任分離が明確 | 設計オーバーヘッド | 中規模以上で推奨 |
| C: ハイブリッド（推奨） | config.ts 新規 + get-event.ts 新規、既存client/index への最小限追加 | バランス良好、テスト容易 | 若干のファイル数増加 | 現プロジェクト規模に最適 |

---

## 設計決定

### Decision: `get_event` の実装方式

- **Context**: 要件3（単一イベント詳細取得）をどのAPIエンドポイントで実現するか
- **Alternatives Considered**:
  1. `GET /events/{id}/` - 専用エンドポイント（存在未確認）
  2. `GET /events/?event_id={id}` - 既存 searchEvents パラメータを使用
- **Selected Approach**: オプション2 — `searchEvents({ event_id: [id] })` を呼び出し、最初の要素を返す
- **Rationale**: connpass API v2に単一取得エンドポイントが確認できない。既存の `request()` 共通関数を流用でき、コードの一貫性が高まる
- **Trade-offs**: レスポンスが `PaginatedResponse<Event>` のため先頭要素抽出が必要。ID不一致時は空配列が返る（404相当処理が必要）
- **Follow-up**: 実装時に `event_id` パラメータの配列指定が connpass API v2 で機能するか動作確認する

### Decision: `get_user_events` vs 分割ツール

- **Context**: 要件5では `get_user_events` 単一ツールを定義したが、既存実装は4ツールに分割
- **Alternatives Considered**:
  1. 単一 `get_user_events` ツール — 要件に忠実、実装はシンプル
  2. 既存の分割ツール設計を維持 — 意図の明確化、より詳細な情報提供
- **Selected Approach**: 既存の分割設計を維持（`get_user_info`, `get_user_attended_events`, `get_user_presenter_events`, `get_user_groups`）
- **Rationale**: 分割設計の方がAIが意図を正確に把握しやすく、ツール呼び出し精度が向上する。既存実装のリファクタリングコストを避けられる
- **Trade-offs**: 要件5の記述を「分割ツール設計」に合わせて更新する必要がある
- **Follow-up**: 要件書の要件5を実装に合わせて更新することを推奨

### Decision: 設定管理の実装方式

- **Context**: 要件7（設定管理）をどこに実装するか
- **Alternatives Considered**:
  1. `index.ts` にインライン実装 — 最小変更
  2. `src/config.ts` に分離 — 単一責任、テスト容易
- **Selected Approach**: `src/config.ts` を新規作成して設定管理を分離
- **Rationale**: 設定の一元管理と単体テスト可能性を確保する。index.ts の可読性を維持する
- **Trade-offs**: ファイルが1つ増えるが軽微
- **Follow-up**: 実装時に `process.env` の読み取りと型変換を config.ts に集約する

### Decision: タイムアウト実装

- **Context**: 要件6・7（APIタイムアウト設定）の実装方法
- **Alternatives Considered**:
  1. `AbortController` を手動管理
  2. `AbortSignal.timeout(ms)` (Node 18+) を使用
- **Selected Approach**: `AbortSignal.timeout(ms)` を使用
- **Rationale**: Node.js 18+ をターゲットとしており、より簡潔に記述できる
- **Trade-offs**: Node.js 18 未満では動作しないが、package.json の engines フィールドで制約済み（想定）
- **Follow-up**: `AbortError` を `ConnpassApiError` でラップしてタイムアウトエラーとして返す処理を追加

---

## リスクと軽減策

- **get_event の event_id パラメータ動作未検証** — 実装前に curl 等でAPIを手動テストして確認する
- **connpass API v2 の非公式な単一イベント取得** — API仕様書にアクセス不可のため、event_id フィルタの動作を実装時に確認が必要
- **テスト未整備** — ゼロカバレッジのままでは実装後の回帰検出が困難。設計後に最優先でテストフレームワーク選定を推奨

---

## 参考文献

- [connpass API v2 公式ドキュメント](https://connpass.com/about/api/v2/) — APIリファレンス（403でアクセス不可）
- [Microsoft Power Platform connpassコネクター](https://learn.microsoft.com/en-us/connectors/connpassip/) — レート制限・パラメータ仕様確認
- [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk) — サーバー実装パターン
- [MCP Build Server ドキュメント](https://modelcontextprotocol.io/docs/develop/build-server) — stdio ログの注意点
