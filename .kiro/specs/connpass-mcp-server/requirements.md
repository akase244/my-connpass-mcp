# 要件定義書

## プロジェクト説明（入力）
connpass MCP server

## はじめに

本仕様は、connpass（IT勉強会・技術イベントプラットフォーム）のAPIと連携するMCP（Model Context Protocol）サーバーの開発に関する要件を定義する。
本サーバーにより、Claude等のAIアシスタントがconnpassのイベント情報・グループ情報・ユーザー情報を自然言語で取得・活用できるようになる。

---

## 要件

### 要件1: MCPプロトコル準拠

**目的:** AIアシスタントユーザーとして、標準的なMCPクライアント（Claude Desktop等）から接続できるサーバーを利用したいので、プロトコルへの完全準拠が必要である。

#### 受け入れ基準

1. The connpass MCP Server shall MCP仕様（stdio transport）に準拠したサーバーとして起動できること。
2. When MCPクライアントが接続を開始した場合、the connpass MCP Server shall 利用可能なツール一覧を返すこと。
3. The connpass MCP Server shall サーバー名・バージョン・機能説明をMCP initialize レスポンスに含めること。
4. If MCPクライアントから不正なリクエスト形式を受信した場合、the connpass MCP Server shall MCPエラーレスポンスを返し、サーバーを継続稼働させること。

---

### 要件2: イベント検索ツール

**目的:** AIアシスタントユーザーとして、キーワードや日付・タグ等の条件でconnpassイベントを検索したいので、適切な検索ツールが必要である。

#### 受け入れ基準

1. The connpass MCP Server shall `search_events` ツールを公開し、connpass API v1の `/api/v1/event/` エンドポイントを呼び出すこと。
2. When `search_events` ツールが呼び出された場合、the connpass MCP Server shall キーワード・開始日・終了日・グループID・件数・開始位置・並び順のパラメータを受け付けること。
3. When connpass APIから検索結果が返った場合、the connpass MCP Server shall イベントタイトル・開催日時・開催場所・参加者数・定員・URL・説明を含む構造化データを返すこと。
4. If 検索結果が0件の場合、the connpass MCP Server shall 空のリストと件数0を含むレスポンスを返すこと。
5. The connpass MCP Server shall 1回のリクエストで最大100件までの検索結果を返せること。
6. When ページネーションパラメータが指定された場合、the connpass MCP Server shall 指定されたオフセットから件数分の結果を返すこと。

---

### 要件3: イベント詳細取得ツール

**目的:** AIアシスタントユーザーとして、特定のイベントIDで詳細情報を取得したいので、詳細取得ツールが必要である。

#### 受け入れ基準

1. The connpass MCP Server shall `get_event` ツールを公開し、イベントIDを引数として受け付けること。
2. When 有効なイベントIDで `get_event` が呼び出された場合、the connpass MCP Server shall イベントの全詳細情報（タイトル・説明・開催日時・場所・参加形式・定員・参加者数・補欠者数・タグ・シリーズ情報・主催者・URL）を返すこと。
3. If 指定されたイベントIDが存在しない場合、the connpass MCP Server shall エラーメッセージとともに404相当のエラー情報を返すこと。

---

### 要件4: グループ（シリーズ）情報取得ツール

**目的:** AIアシスタントユーザーとして、connpassのグループ情報を取得したいので、グループ情報取得ツールが必要である。

#### 受け入れ基準

1. The connpass MCP Server shall `search_groups` ツールを公開し、グループ名・サブドメイン等の条件で検索できること。
2. When `search_groups` ツールが呼び出された場合、the connpass MCP Server shall グループ名・説明・メンバー数・イベント開催数・URLを含む情報を返すこと。
3. When グループIDが指定された場合、the connpass MCP Server shall そのグループに紐づくイベント一覧を返せること。

---

### 要件5: ユーザー情報取得ツール

**目的:** AIアシスタントユーザーとして、connpassユーザーの公開情報を取得したいので、ユーザー情報取得ツールが必要である。

#### 受け入れ基準

1. The connpass MCP Server shall `get_user_events` ツールを公開し、ニックネームを引数として受け付けること。
2. When 有効なニックネームで `get_user_events` が呼び出された場合、the connpass MCP Server shall そのユーザーが主催・参加するイベント一覧を返すこと。
3. If 指定されたニックネームが存在しない場合、the connpass MCP Server shall エラーメッセージを返すこと。

---

### 要件6: エラーハンドリングと堅牢性

**目的:** AIアシスタントユーザーとして、API障害やネットワーク障害時も適切なエラーメッセージを受け取りたいので、堅牢なエラーハンドリングが必要である。

#### 受け入れ基準

1. If connpass APIがHTTPエラー（4xx/5xx）を返した場合、the connpass MCP Server shall ステータスコードとエラー内容を含むMCPエラーレスポンスを返すこと。
2. If ネットワークタイムアウトが発生した場合、the connpass MCP Server shall タイムアウトエラーを返し、サーバーを継続稼働させること。
3. The connpass MCP Server shall APIリクエストのタイムアウト値を設定可能にすること（デフォルト30秒）。
4. If connpass APIのレート制限（429 Too Many Requests）に達した場合、the connpass MCP Server shall レート制限エラーメッセージを返すこと。
5. The connpass MCP Server shall エラー発生時にスタックトレースをログとして記録し、ユーザーには安全なエラーメッセージのみを返すこと。

---

### 要件7: 設定管理

**目的:** 開発者として、サーバーの動作設定を柔軟に変更したいので、環境変数による設定管理が必要である。

#### 受け入れ基準

1. The connpass MCP Server shall 環境変数またはコマンドライン引数でAPIタイムアウト値を設定できること。
2. The connpass MCP Server shall connpass APIのベースURL（デフォルト: `https://connpass.com`）を環境変数で上書きできること。
3. The connpass MCP Server shall デバッグログの有効/無効を環境変数（`DEBUG` または `LOG_LEVEL`）で制御できること。
4. Where APIキー認証がconnpassにより要求される場合、the connpass MCP Server shall 環境変数でAPIキーを設定し、全リクエストのヘッダーに自動付与できること。

---

### 要件8: ツールの入力バリデーション

**目的:** AIアシスタントユーザーとして、不正な入力でも分かりやすいエラーメッセージを受け取りたいので、入力バリデーションが必要である。

#### 受け入れ基準

1. When ツールが呼び出された場合、the connpass MCP Server shall 必須パラメータの存在チェックを行い、不足時はエラーメッセージを返すこと。
2. If 日付パラメータが `YYYYMMDD` 形式でない場合、the connpass MCP Server shall フォーマットエラーを返すこと。
3. If 件数パラメータが1未満または100超の値の場合、the connpass MCP Server shall 範囲外エラーを返すこと。
4. The connpass MCP Server shall 各ツールのパラメータをJSON Schemaで定義し、MCPクライアントに公開すること。
