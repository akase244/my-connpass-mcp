# 技術設計書: connpass MCP Server

## 概要

connpass MCP Serverは、connpass APIと連携してITイベント・勉強会情報をAIアシスタントに提供するModel Context Protocol（MCP）サーバーである。本設計は、既存の高品質な実装（`my-connpass-mcp-spec-kit`）を基盤として、不足機能を最小コストで補完する拡張戦略を採用する。

**目的**: Claude Desktop等のMCPクライアントからconnpassのイベント・グループ・ユーザー情報を自然言語で取得・活用できる環境を提供する。

**ユーザー**: AIアシスタントユーザーおよびAIエージェントが、connpassの公開情報を検索・閲覧するために利用する。

**影響範囲**: 既存の `my-connpass-mcp-spec-kit` コードベースに `src/config.ts`、`src/tools/get-event.ts` を追加し、`src/connpass-client.ts` および `src/index.ts` に最小限の変更を加える。

### ゴール

- connpass API v2の主要エンドポイント（イベント・グループ・ユーザー）を全てMCPツールとして公開する
- イベントID指定による単一イベント詳細取得（`get_event`）を追加する
- 環境変数による設定管理（APIタイムアウト・ログレベル）を実装する
- MCP仕様（stdio transport）への完全準拠を維持する

### 非ゴール

- connpassへの書き込み操作（イベント作成・参加登録等）
- クライアントサイドのレート制限トラッキング・キャッシュ
- OAuth認証フロー（APIキー認証のみ対応）
- ユニットテスト整備（品質向上フェーズに委譲）
- `get_user_events` の単一ツール統合（分割ツール設計を維持）

---

## 要件トレーサビリティ

| 要件 | 概要 | コンポーネント | インターフェース | フロー |
|------|------|--------------|----------------|--------|
| 1.1 | stdio transportで起動 | MCPServer | StdioServerTransport | Server Startup Flow |
| 1.2 | ツール一覧の返却 | MCPServer | server.tool() | — |
| 1.3 | サーバーメタデータ | MCPServer | McpServer({name, version}) | — |
| 1.4 | 不正リクエスト時のエラー返却 | MCPServer | MCP Error Response | — |
| 2.1–2.6 | search_events ツール | SearchEventsTool, ConnpassApiClient | searchEvents() | Tool Invocation Flow |
| 3.1–3.3 | get_event ツール | GetEventTool, ConnpassApiClient | searchEvents({event_id}) | Tool Invocation Flow |
| 4.1–4.3 | search_groups ツール | SearchGroupsTool, ConnpassApiClient | searchGroups() / searchEvents({group_id}) | Tool Invocation Flow |
| 5.1–5.3 | ユーザー情報（4分割ツール） | UserTool群, ConnpassApiClient | getUserInfo / getUserAttendedEvents 等 | Tool Invocation Flow |
| 6.1–6.5 | エラーハンドリング | ConnpassApiClient, ErrorHandler | ConnpassApiError | Error Flow |
| 7.1–7.4 | 設定管理 | ConfigManager | getConfig() | — |
| 8.1–8.4 | 入力バリデーション | 各ToolSchema (Zod) | Zodスキーマ | — |

---

## アーキテクチャ

### 既存アーキテクチャの分析

既存実装は4層の明確なレイヤー構造を持つ：

1. **エントリーレイヤー** (`src/index.ts`): MCPサーバー初期化・ツール登録・transport接続
2. **ツールレイヤー** (`src/tools/*.ts`): Zodスキーマ・説明・ハンドラーの3要素セット
3. **クライアントレイヤー** (`src/connpass-client.ts`): connpass HTTP APIラッパー
4. **サポートレイヤー** (`src/types.ts`, `src/errors.ts`, `src/formatter.ts`): 型・エラー・フォーマット

制約として遵守すべきパターン：
- ツールハンドラーは `{ content: [{ type: "text", text: string }] }` 形式のみ返却
- ログ出力は `console.error` (stderr) のみ使用（stdout汚染禁止）
- Zodスキーマの `.shape` プロパティを `server.tool()` に渡す

### アーキテクチャパターン・境界マップ

```mermaid
graph TB
    MCPClient[MCP Client]

    subgraph MCPServer[MCP Server Process]
        Entry[index.ts\nServer Entry]
        Config[config.ts\nNEW]

        subgraph Tools[Tool Layer]
            SE[search-events.ts]
            GE[get-event.ts\nNEW]
            SG[search-groups.ts]
            UI[get-user-info.ts]
            UA[get-user-attended-events.ts]
            UP[get-user-presenter-events.ts]
            UG[get-user-groups.ts]
            EP[get-event-presentations.ts]
        end

        subgraph Support[Support Layer]
            Client[connpass-client.ts\nModified]
            Types[types.ts]
            Errors[errors.ts]
            Formatter[formatter.ts]
        end
    end

    ConnpassAPI[connpass API v2\nhttps://connpass.com/api/v2]

    MCPClient -- stdio JSON-RPC --> Entry
    Entry --> Config
    Entry --> Tools
    Tools --> Client
    Tools --> Formatter
    Tools --> Errors
    Client --> Types
    Client --> Errors
    Client -- HTTPS X-API-Key --> ConnpassAPI
```

**アーキテクチャ統合**:
- 採用パターン: レイヤードアーキテクチャ（既存踏襲）
- 新コンポーネント: `config.ts`（設定管理の責任分離）、`get-event.ts`（要件3対応）
- 既存パターン: ツール3要素セット（Schema/Description/Handler）を全ての新ツールに適用
- ステアリング準拠: Type Safety（Zod + TypeScript strict）、Single Responsibility

### テクノロジースタック

| レイヤー | 採用技術 / バージョン | フィーチャー内の役割 | 備考 |
|---------|---------------------|---------------------|------|
| MCP Protocol | @modelcontextprotocol/sdk ^1.26.0 | サーバー・ツール登録・stdio transport | 既存踏襲 |
| 言語 | TypeScript 5.9.3（strict mode） | 全実装 | 既存踏襲 |
| ランタイム | Node.js 18+ / ESM | サーバー実行・fetch API | AbortSignal.timeout() 利用 |
| 入力検証 | zod ^3.25.76 | MCPツールパラメータ検証 | SDK内部でZod v4互換 |
| HTTP | Node.js built-in fetch | connpass API呼び出し | AbortSignal.timeout追加 |

---

## システムフロー

### ツール呼び出しフロー

```mermaid
sequenceDiagram
    participant C as MCP Client
    participant S as index.ts
    participant T as Tool Handler
    participant AC as connpass-client.ts
    participant Cfg as config.ts
    participant API as connpass API v2

    C->>S: tool call request (JSON-RPC)
    S->>T: invoke handler(args)
    T->>T: Zod validation (schema.shape)
    T->>AC: searchEvents / getEvent / etc.
    AC->>Cfg: getConfig() timeoutMs baseUrl apiKey
    AC->>API: GET /events/ (X-API-Key header, AbortSignal)
    alt Success
        API-->>AC: 200 OK JSON
        AC-->>T: PaginatedResponse<Event>
        T-->>S: content text (formatted)
        S-->>C: tool result
    else ConnpassApiError
        API-->>AC: 4xx / 5xx / timeout
        AC-->>T: throw ConnpassApiError
        T-->>S: content text (error msg) + isError: true
        S-->>C: tool error result
    end
```

### エラーフロー

```mermaid
graph TB
    Err[ConnpassApiError]
    Err --> Auth{statusCode == 401}
    Err --> Rate{statusCode == 429}
    Err --> Server{statusCode >= 500}
    Err --> Network{isNetworkError == true}
    Err --> Timeout{isTimeoutError == true}
    Auth --> M1[APIキー無効メッセージ]
    Rate --> M2[レート制限メッセージ]
    Server --> M3[サーバー一時障害メッセージ]
    Network --> M4[ネットワーク接続エラーメッセージ]
    Timeout --> M5[タイムアウトエラーメッセージ]
```

---

## コンポーネントとインターフェース

### コンポーネントサマリー

| コンポーネント | レイヤー | 役割 | 要件カバレッジ | 主要依存 | コントラクト |
|--------------|---------|------|--------------|---------|------------|
| ConfigManager | Support | 環境変数からサーバー設定を一元読み込み | 7.1–7.4 | process.env | Service |
| ConnpassApiClient | Client | connpass API v2 HTTPラッパー | 2.1, 3.1, 4.1, 5.1, 6.1–6.4 | fetch, ConfigManager | Service |
| GetEventTool | Tool | イベントID指定による単一イベント取得 | 3.1–3.3, 8.1–8.4 | ConnpassApiClient, Formatter | Service |
| SearchEventsTool | Tool | 条件指定イベント検索（既存・要件定義との整合のみ） | 2.1–2.6, 8.2–8.3 | ConnpassApiClient, Formatter | Service |
| SearchGroupsTool | Tool | グループ検索（既存） | 4.1–4.2 | ConnpassApiClient, Formatter | Service |
| UserTool群 | Tool | ユーザー情報4ツール（既存） | 5.1–5.3 | ConnpassApiClient, Formatter | Service |
| MCPServer | Entry | ツール登録・stdio transport管理 | 1.1–1.4 | SDK, 全Tool | — |

---

### Support Layer

#### ConfigManager

| フィールド | 詳細 |
|-----------|------|
| Intent | 環境変数からサーバー設定を読み込み、型安全な設定オブジェクトを提供する |
| Requirements | 7.1, 7.2, 7.3, 7.4 |

**責務と制約**:
- `CONNPASS_API_KEY`、`CONNPASS_TIMEOUT_MS`、`CONNPASS_BASE_URL`、`LOG_LEVEL` の読み込み
- デフォルト値の適用（タイムアウト: 30000ms、ベースURL: `https://connpass.com/api/v2`）
- 設定はモジュールロード時に一度評価し、以降はイミュータブルなオブジェクトとして参照
- APIキーが未設定の場合 `console.error` で警告を出力（既存挙動の移譲）

**依存関係**:
- Inbound: `index.ts` — 初期化時に参照 (P0)
- Inbound: `connpass-client.ts` — タイムアウト値・ベースURLの取得 (P0)
- External: `process.env` — Node.js 環境変数 (P0)

**コントラクト**: Service [x]

##### Service Interface
```typescript
interface ServerConfig {
  readonly apiKey: string | undefined;
  readonly baseUrl: string;
  readonly timeoutMs: number;
  readonly logLevel: "debug" | "info" | "error";
}

function getConfig(): ServerConfig;
```
- Preconditions: なし（環境変数が未設定の場合はデフォルト値を使用）
- Postconditions: `baseUrl` は末尾スラッシュなし。`timeoutMs` は正の整数。
- Invariants: 返却値はイミュータブル

**実装メモ**:
- Integration: `src/config.ts` として新規作成
- Validation: `CONNPASS_TIMEOUT_MS` は `parseInt()` で変換し、NaN・0以下の場合はデフォルト30000を使用
- Risks: 環境変数の読み込みタイミング（モジュール初期化時）と動的変更の非対応に注意

---

#### ConnpassApiClient（修正）

| フィールド | 詳細 |
|-----------|------|
| Intent | connpass API v2へのHTTPリクエストを実行し、型付きPaginatedResponseを返す |
| Requirements | 2.1, 3.1, 4.1, 5.1, 6.1–6.4, 7.1–7.3 |

**責務と制約**:
- `request<T>()` 共通関数に `AbortSignal.timeout(timeoutMs)` を追加（タイムアウト対応）
- `getApiKey()` の参照先を `config.ts` の `getConfig().apiKey` に変更
- `BASE_URL` の参照先を `config.ts` の `getConfig().baseUrl` に変更
- タイムアウト時の `AbortError` を `ConnpassApiError(msg, null, false, true)` でラップして上位に伝播（`isTimeoutError: true`）
- ToolハンドラーはConfigManagerを直接参照しない。Config参照はConnpassApiClient内部に限定する

**依存関係**:
- Inbound: 各 Tool Handler (P0)
- Outbound: ConfigManager (P0)
- External: connpass API v2 / Node.js fetch (P0)

**コントラクト**: Service [x]

##### Service Interface（変更部分のみ）
```typescript
// 既存インターフェースを維持し、request() 内部に以下の変更を加える
async function request<T>(
  path: string,
  params: Record<string, string | string[]>,
  itemsKey: string,
): Promise<PaginatedResponse<T>>
// 変更点1: getConfig() を呼び出し apiKey / baseUrl / timeoutMs を取得
// 変更点2: fetch 呼び出しに signal: AbortSignal.timeout(timeoutMs) を追加
// 変更点3: AbortError を ConnpassApiError(msg, null, false, true) でラップ
```

`errors.ts` への追加（Issue 1 対応・案A）:
```typescript
// ConnpassApiError コンストラクターに isTimeoutError を追加
class ConnpassApiError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number | null,
    public readonly isNetworkError: boolean = false,
    public readonly isTimeoutError: boolean = false,  // 追加
  ) { ... }
}

// 新規型ガード関数
function isTimeoutError(error: unknown): error is ConnpassApiError;
```

- Preconditions: `getConfig().apiKey` が設定済み
- Postconditions: 成功時は`PaginatedResponse<T>`を返す。失敗時は必ず `ConnpassApiError` を throw
- Invariants: `request()` はリトライを行わない。Config参照はこの関数内で完結する

**実装メモ**:
- Integration: `AbortError` は `error instanceof DOMException && error.name === "AbortError"` で判定
- Validation: レスポンスの `itemsKey` が存在しない場合は空配列を返す（既存挙動の維持）
- Risks: `AbortSignal.timeout()` はNode.js 18+でのみ利用可能。package.jsonのengines制約を確認

---

### Tool Layer

#### GetEventTool（新規）

| フィールド | 詳細 |
|-----------|------|
| Intent | イベントIDを受け取り、単一イベントの全詳細情報を返す |
| Requirements | 3.1, 3.2, 3.3, 8.1, 8.4 |

**責務と制約**:
- `event_id` (number, 必須) を引数として受け取る
- `searchEvents({ event_id: [String(args.event_id)] })` を呼び出し、最初の要素を取得
- 結果が空の場合（events.length === 0）は「イベントが見つかりません」エラーを返す
- 返却形式はMCPテキストコンテンツ（`{ type: "text", text: string }`）

**依存関係**:
- Inbound: MCPServer (P0)
- Outbound: ConnpassApiClient.searchEvents() (P0)
- Outbound: Formatter.formatEventDetail() または formatEventList() (P1)

**コントラクト**: Service [x]

##### Service Interface
```typescript
// ツールスキーマ
const getEventSchema: z.ZodObject<{
  event_id: z.ZodNumber;  // 必須: 取得するイベントのID
}>

// ツール説明
const getEventDescription: string;  // "指定したIDのconnpassイベント詳細を取得する"

// ハンドラー
async function handleGetEvent(
  args: { event_id: number }
): Promise<{ content: [{ type: "text"; text: string }]; isError?: true }>
```

- Preconditions: `args.event_id` は正の整数
- Postconditions: 成功時はイベント詳細テキストを返す。イベント未検出時・エラー時は `isError: true` を付与
- Invariants: エラーメッセージはユーザー向けの安全な日本語のみ

**実装メモ**:
- Integration: `src/tools/get-event.ts` として新規作成し、`src/index.ts` に `server.tool("get_event", ...)` を追加
- Validation: `event_id` は Zod の `z.number().int().positive()` で検証
- Risks: connpass APIが `event_id` パラメータを配列指定で受け付けるか、実装時に動作確認が必要

---

#### SearchEventsTool（既存・スキーマ更新）

| フィールド | 詳細 |
|-----------|------|
| Intent | キーワード・日付・都道府県等の条件でイベントを検索する |
| Requirements | 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 8.2, 8.3 |

**責務と制約**:
- 既存実装はほぼ要件を充足。Zodスキーマの調整のみ行う
- `ym` パラメータに正規表現バリデーション追加（`/^\d{6}$/`）
- `ymd` パラメータに正規表現バリデーション追加（`/^\d{8}$/`）

**実装メモ**:
- `count` の範囲制約 `z.number().min(1).max(100)` は既に実装済み
- `order` の Union型 `z.union([z.literal(1), z.literal(2), z.literal(3)])` は既に実装済み

---

#### UserTool群（既存・設計整合）

要件5は「分割ツール設計を維持」する設計判断に基づき、以下4ツールを既存実装のまま維持する（`research.md` Decision参照）。

| ツール名 | 要件マッピング | 変更 |
|---------|--------------|------|
| `get_user_info` | 5.1, 5.2, 5.3 | なし |
| `get_user_attended_events` | 5.1, 5.2 | なし |
| `get_user_presenter_events` | 5.1, 5.2 | なし |
| `get_user_groups` | 5.1, 5.2 | なし |

---

### Entry Layer

#### MCPServer（既存・最小修正）

| フィールド | 詳細 |
|-----------|------|
| Intent | MCPサーバーの初期化、全ツールの登録、stdio transportへの接続 |
| Requirements | 1.1, 1.2, 1.3, 1.4 |

**変更内容**:
- `getConfig()` を import して起動時にAPIキー検証ロジックを `config.ts` に委譲
- `get_event` ツールの import と `server.tool()` 登録を追加

---

## データモデル

### ドメインモデル

既存の型定義（`src/types.ts`）が全要件を充足しているため変更なし。

```mermaid
graph LR
    Event -->|belongs to| Group
    Event -->|owned by| User
    Presentation -->|belongs to| Event
    Presentation -->|presented by| UserSummary
    Group -->|has many| Event
    User -->|attends / organizes| Event
```

**`Event` 型の主要フィールド**（要件3.2の完全詳細情報に対応）:

| フィールド | 型 | 要件マッピング |
|-----------|-----|--------------|
| id | number | 3.1 イベントID |
| title | string | 2.3, 3.2 タイトル |
| description | string \| null | 3.2 説明 |
| started_at | string \| null | 2.3, 3.2 開催開始日時 |
| ended_at | string \| null | 3.2 開催終了日時 |
| place / address | string \| null | 2.3, 3.2 場所・住所 |
| limit | number \| null | 2.3, 3.2 定員 |
| accepted | number | 2.3, 3.2 参加者数 |
| waiting | number | 3.2 補欠者数 |
| event_type | "participation" \| "advertisement" | 3.2 参加形式 |
| open_status | "preopen" \| "open" \| "close" \| "cancelled" | 3.2 公開状態 |
| hash_tag | string \| null | 3.2 タグ |
| group | GroupSummary \| null | 3.2 シリーズ情報 |
| owner_nickname | string | 3.2 主催者 |
| url | string | 2.3, 3.2 URL |

### データコントラクト・統合

connpass API v2 リクエスト/レスポンス形式（`GET /events/`）:

| パラメータ | 型 | 説明 |
|-----------|-----|------|
| event_id | string[] | イベントIDフィルタ（get_event で使用） |
| keyword | string[] | AND検索キーワード |
| ymd | string[] | 年月日フィルタ（YYYYMMDD形式） |
| count | string | 取得件数（1-100） |
| order | string | 並び順（1/2/3） |

レスポンス形式: `{ results_returned, results_available, results_start, events: Event[] }`

---

## エラーハンドリング

### エラー戦略

全エラーを `ConnpassApiError` クラスに集約し、`getErrorMessage()` 関数で日本語の安全なメッセージに変換してMCPクライアントに返却する。スタックトレースは `console.error` (stderr) にのみ出力する。

### エラー分類と応答

| エラー種別 | 検出条件 | ユーザーメッセージ（日本語） | MCP isError |
|-----------|---------|--------------------------|------------|
| 認証エラー | statusCode === 401 | APIキー無効の旨とCONNPASS_API_KEY設定を促すメッセージ | true |
| レート制限 | statusCode === 429 | 時間を置いて再試行を促すメッセージ | true |
| サーバーエラー | statusCode >= 500 | サービス一時停止の旨のメッセージ | true |
| ネットワークエラー | isNetworkError === true | 接続確認を促すメッセージ | true |
| タイムアウト（新規） | isTimeoutError === true | APIタイムアウトの旨とリトライを促すメッセージ | true |
| イベント未検出 | events.length === 0 | 指定IDのイベントが見つからない旨のメッセージ | true |
| その他 | 上記以外 | 予期しないエラーの旨のメッセージ | true |

### モニタリング

- エラー発生時はスタックトレースを `console.error` へ出力（stderr → ログ収集ツールで捕捉）
- `LOG_LEVEL=debug` 時は全APIリクエストURL・レスポンスコードを `console.error` へ出力

---

## テスト戦略

### ユニットテスト（優先実装対象）

- `config.ts`: 環境変数の有無・型変換・デフォルト値適用の正確性を検証
- `get-event.ts`: イベント正常取得・0件時エラー・ConnpassApiError伝播を検証
- `errors.ts`: 各エラー判定関数（isRateLimitError等）の正確性を検証
- Zodスキーマ: `ym`/`ymd` の正規表現バリデーション（有効・無効フォーマット）を検証

### インテグレーションテスト

- `ConnpassApiClient`: fetchをモック化し、正常系・各エラー系・タイムアウトを検証
- ツールハンドラー結合テスト: モックAPIクライアントでMCPレスポンス形式を検証

### テストフレームワーク選定

`vitest`（ESM対応・TypeScript native・高速）を推奨。詳細は `research.md` の Design Decisions を参照。

---

## セキュリティ考慮事項

- `CONNPASS_API_KEY` は環境変数でのみ管理し、コードや設定ファイルにハードコードしない
- APIキーはエラーメッセージ・ログに含めない（`getApiKey()` のエラーメッセージは鍵の値を含まない）
- 外部から受け取った入力（ツール引数）は全てZodスキーマで検証してからAPIに渡す
- ユーザー向けエラーメッセージにはスタックトレース・内部情報を含めない

---

## パフォーマンス・スケーラビリティ

- タイムアウトデフォルト値: 30秒（connpass APIの通常レスポンス時間を考慮）
- connpass API v2 レート制限: 100リクエスト/60秒（参考: Power Platformコネクター仕様）
- 本MCPサーバーはシングルプロセス・シングルユーザー用途を想定（Claude Desktop利用）
- キャッシュ・コネクションプールは現スコープ外

---

## 参考文献

詳細な調査記録・設計決定の根拠は `research.md` を参照。

- [connpass API v2 公式ドキュメント](https://connpass.com/about/api/v2/)
- [Microsoft Power Platform connpassコネクター](https://learn.microsoft.com/en-us/connectors/connpassip/)
- [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk)
- [MCP Build Server ドキュメント](https://modelcontextprotocol.io/docs/develop/build-server)
