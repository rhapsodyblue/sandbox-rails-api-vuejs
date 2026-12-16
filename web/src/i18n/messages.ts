import { currentLocale } from './locale'

/**
 * Japanese for every English text the pages show, keyed by the English text (the development
 * language). Copied from sandbox-kmp-ktor-swift-remix (`web/app/i18n/messages.ts`), whose words
 * follow its iOS app's translations; keep the shared entries in step with it.
 *
 * The keys include the messages the API sends in English (validation issues, "Task not found") and
 * the status labels: the API stays English. When the API adds or changes a message, add or change it
 * here; an unknown message is shown in English.
 *
 * `{name}` marks a value filled in by `t(key, { name })`. A key with a note in parentheses, such as
 * "Edit task (button)", is an English text that needs another translation in one place; `english`
 * gives the text English pages show for it.
 */
const ja = {
  // Layout and list
  Tasks: 'タスク',
  'Create and manage your tasks.': 'タスクを作成・管理できます。',
  'New task': '新規タスク',
  // The buttons that open the create form (the list's header and its empty state): 新規作成, so they
  // differ from the form's own 作成.
  'New task (button)': '新規作成',
  'Create task (empty state)': '新規作成',
  'No tasks yet': 'タスクはまだありません',
  'Create a task to get started.': 'タスクを作成して始めましょう。',
  Task: 'タスク',
  Status: 'ステータス',
  Actions: '操作',
  'Status: {status}': '状態: {status}',
  'Logged in as {email}': '{email} でログイン中',
  'Logged in as {email} (admin)': '{email} でログイン中（管理者）',
  'Log out': 'ログアウト',
  // The theme choice in the sidebar (this app's own)
  Theme: 'テーマ',
  System: 'システム',
  Light: 'ライト',
  Dark: 'ダーク',
  // This app's user menu: Keycloak usernames rather than the kmp app's email addresses.
  'Logged in as {username}': '{username} でログイン中',
  'Logged in as {username} (admin)': '{username} でログイン中（管理者）',
  'Account menu': 'アカウントメニュー',
  // The sidebar's toggle and its resizable edge (this app's own)
  'Close sidebar': 'サイドバーを閉じる',
  'Open sidebar': 'サイドバーを開く',
  'Sidebar width': 'サイドバーの幅',
  // Deleting
  Delete: '削除',
  'Delete {title}': '{title}を削除',
  'Delete task?': 'タスクを削除しますか？',
  'Delete “{title}”? This action cannot be undone.':
    '「{title}」を削除しますか？この操作は取り消せません。',
  'Delete task': '削除',
  Cancel: 'キャンセル',
  // Task pages and the form
  'Task details': 'タスクの詳細',
  'Back to tasks': 'タスク一覧に戻る',
  'Back to task': 'タスクに戻る',
  'Create a task': 'タスクを作成',
  'Write it down, then make it happen.': '書き出して、実行に移しましょう。',
  'Create task': '作成',
  'Edit task': 'タスクを編集',
  // The detail page's button: the verb alone, as the page shows the task (the heading stays タスクを編集).
  'Edit task (button)': '編集',
  'Make changes to keep things up to date.': '内容を更新して、最新の状態に保ちましょう。',
  'Save changes': '保存',
  'No description has been added.': '説明はまだありません。',
  'Task name': 'タスク名',
  'e.g. Prepare project proposal': '例：企画書を準備する',
  Description: '説明',
  Optional: '任意',
  'Add a few details to help you get started...':
    '取りかかりやすいように、詳細を書き添えましょう...',
  'Required field': '必須項目',
  // Loading and errors (this app's own: the SPA loads its data after the page shows)
  'Loading…': '読み込み中…',
  'The task could not be deleted. Please try again.':
    'タスクを削除できませんでした。もう一度お試しください。',
  // Errors
  'Task not found': 'タスクが見つかりません',
  Error: 'エラー',
  Retry: '再試行',
  'An unexpected error occurred. Please try again.':
    '予期しないエラーが発生しました。もう一度お試しください。',
  'Page not found': 'ページが見つかりません',
  'We couldn’t find the page you were looking for.': 'お探しのページは見つかりませんでした。',
  'Return to tasks': 'タスク一覧へ',
  // Sign-in
  'Log in': 'ログイン',
  'Log in to Task Manager': 'Task Manager にログイン',
  // This app's sign-in page (Keycloak shows the sign-in form).
  'Continue to Keycloak to log in.': 'Keycloak のログイン画面に移動します。',
  'Could not reach the login service. Please try again later.':
    'ログインのサービスに接続できませんでした。しばらくしてからもう一度お試しください。',
  'Enter your email and password to continue.': 'メールアドレスとパスワードを入力してください。',
  Email: 'メールアドレス',
  Password: 'パスワード',

  // Status labels (`lib/task.ts`) and the API's messages (English there; see above)
  'To do': '未着手',
  'In progress': '進行中',
  Done: '完了',
  // Validation (`lib/task.ts` and the API)
  'Title is required': 'タイトルを入力してください',
  'Title must be 200 characters or fewer': 'タイトルは200文字以内で入力してください',
  'Description must be 2000 characters or fewer': '説明は2000文字以内で入力してください',
  'Title must be a string': 'タイトルは文字列で指定してください',
  'Description must be a string': '説明は文字列で指定してください',
  'Status must be one of TODO, IN_PROGRESS, DONE':
    'ステータスは TODO、IN_PROGRESS、DONE のいずれかを指定してください',
  // Sign-in (from the kmp app; Phase 4 signs in with Keycloak)
  'Email address is required': 'メールアドレスを入力してください',
  'Password is required': 'パスワードを入力してください',
  'Try another email address or password.': 'メールアドレスまたはパスワードが正しくありません。',
  // Error messages (`errorMessageOf` in `lib/api.ts`)
  'Please fix the errors below.': '以下のエラーを修正してください。',
  'Task not found.': 'タスクが見つかりません。',
  'The server ran into a problem. Please try again.':
    'サーバーで問題が発生しました。もう一度お試しください。',
  'Could not reach the server. Check your connection and try again.':
    'サーバーに接続できませんでした。接続を確認して、もう一度お試しください。',
  'The server sent an unexpected response.': 'サーバーから予期しない応答がありました。',
  'An unexpected error occurred.': '予期しないエラーが発生しました。',
  'Your session has expired. Please log in again.':
    'セッションの有効期限が切れました。もう一度ログインしてください。',
} as const satisfies Record<string, string>

/** An English text the pages show. A text missing from the Japanese table fails the type check. */
export type MessageKey = keyof typeof ja

/** The English text of keys that carry a note (see above). */
const english: Partial<Record<MessageKey, string>> = {
  'Edit task (button)': 'Edit task',
  'New task (button)': 'New task',
  'Create task (empty state)': 'Create task',
}

const tables: Record<string, Readonly<Record<string, string>>> = { ja }

function lookup(key: string): string {
  return tables[currentLocale()]?.[key] ?? english[key as MessageKey] ?? key
}

function fill(text: string, values: Readonly<Record<string, string>>): string {
  return text.replace(/\{(\w+)\}/g, (match, name: string) => values[name] ?? match)
}

/** `key` in the pages' language, with each `{name}` replaced by `values[name]`. */
export function t(key: MessageKey, values: Readonly<Record<string, string>> = {}): string {
  return fill(lookup(key), values)
}

/**
 * `key` in the pages' language, split around its one `{name}` placeholder, for markup
 * around the value: `const [before, after] = tParts('Logged in as {email}')`. The order of the
 * parts follows the language ("Logged in as X" / "X でログイン中").
 */
export function tParts(key: MessageKey): [before: string, after: string] {
  const [before = '', after = ''] = lookup(key).split(/\{\w+\}/)
  return [before, after]
}

/**
 * A message from the API (validation, "Task not found") or `lib/` (a status label, an error message)
 * in the pages' language; unknown messages stay English.
 */
export function translateMessage(english: string): string {
  return lookup(english)
}
